-- ============================================================================
-- MARKETPLACE HARDENING + MISSING FEATURES
-- ============================================================================
-- Run AFTER 20260903_full_database_setup.sql and 20260904_order_chat.sql.
-- Idempotent: safe to re-run.
--
-- What it does
--   1. Closes direct client access to money, stock, order and moderation data.
--      Orders are now written only by SECURITY DEFINER functions that compute
--      every price on the server.
--   2. Adds the tables the app already expected (payments) and the ones needed
--      for returns, addresses, newsletter and rate limiting.
--
-- Deploy the application code together with this migration: the new code calls
-- functions defined here, and the old code writes to tables this locks down.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 0. HELPERS (SECURITY DEFINER so policies can't recurse into each other)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
$$;

CREATE OR REPLACE FUNCTION public.owns_order(p_order_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id AND user_id = auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.vendor_on_order(p_order_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.suborders s
    JOIN public.vendors v ON v.id = s.vendor_id
    WHERE s.order_id = p_order_id AND v.user_id = auth.uid()
  )
$$;

-- ============================================================================
-- 1. SCHEMA CHANGES
-- ============================================================================

-- 1.1 Statuses the application already models -------------------------------
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (status IN (
  'pending','confirmed','processing','partially_shipped','shipped',
  'partially_delivered','delivered','completed','cancelled','returned','refunded'));

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN (
  'pending','processing','paid','failed','cancelled','refunded','partially_refunded'));

ALTER TABLE public.suborders DROP CONSTRAINT IF EXISTS suborders_status_check;
ALTER TABLE public.suborders ADD CONSTRAINT suborders_status_check CHECK (status IN (
  'pending','accepted','processing','ready_for_delivery','out_for_delivery',
  'delivered','cancelled','returned','refunded'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS promo_code_id UUID REFERENCES public.promo_codes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS promo_code TEXT;

ALTER TABLE public.suborders
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

-- 1.2 Variants (re-asserted: 20260902 is skipped on a fresh database) --------
ALTER TABLE public.cart_items  ADD COLUMN IF NOT EXISTS variant_selections JSONB;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_selections JSONB;
ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_product_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_product_variants_unique
  ON public.cart_items (user_id, product_id, md5(COALESCE(variant_selections::text, '')));

-- 1.3 Quantities, stock and prices can never be negative ---------------------
DELETE FROM public.cart_items WHERE quantity < 1;
UPDATE public.cart_items SET quantity = 999 WHERE quantity > 999;
ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS cart_items_quantity_check;
ALTER TABLE public.cart_items ADD CONSTRAINT cart_items_quantity_check CHECK (quantity BETWEEN 1 AND 999);

UPDATE public.products SET stock_quantity = 0 WHERE stock_quantity IS NULL OR stock_quantity < 0;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_stock_nonneg;
ALTER TABLE public.products ADD CONSTRAINT products_stock_nonneg CHECK (stock_quantity >= 0);
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_nonneg;
ALTER TABLE public.products ADD CONSTRAINT products_price_nonneg CHECK (price >= 0) NOT VALID;

-- 1.4 Order history must survive product and account deletion ----------------
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT;

ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_auth_users_fkey;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_profiles_fkey;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;
ALTER TABLE public.orders ADD CONSTRAINT orders_user_id_auth_users_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD CONSTRAINT orders_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 1.5 Notification links stay on this site -----------------------------------
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_link_relative;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_link_relative
  CHECK (link IS NULL OR (link LIKE '/%' AND link NOT LIKE '//%' AND link NOT LIKE '/\%')) NOT VALID;

-- 1.6 New tables --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL CHECK (provider IN ('cod','esewa','khalti','stripe')),
  amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending','processing','paid','failed','cancelled','refunded','partially_refunded')),
  provider_reference TEXT,
  provider_payload JSONB,
  idempotency_key TEXT NOT NULL UNIQUE,
  error_message TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
-- One gateway transaction can settle only one order.
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_reference_unique
  ON public.payments(provider, provider_reference) WHERE provider_reference IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.return_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  suborder_id UUID REFERENCES public.suborders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'return' CHECK (kind IN ('return','cancellation')),
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','refunded')),
  refund_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  refund_reference TEXT,
  admin_notes TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_return_requests_order ON public.return_requests(order_id);
CREATE UNIQUE INDEX IF NOT EXISTS return_requests_one_open_per_suborder
  ON public.return_requests(suborder_id) WHERE status IN ('pending','approved');

CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home' CHECK (char_length(label) BETWEEN 1 AND 40),
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  phone TEXT NOT NULL CHECK (char_length(phone) BETWEEN 7 AND 20),
  address TEXT NOT NULL CHECK (char_length(address) BETWEEN 5 AND 300),
  city TEXT NOT NULL CHECK (char_length(city) BETWEEN 2 AND 100),
  postal_code TEXT CHECK (char_length(postal_code) <= 20),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON public.addresses(user_id);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup ON public.rate_limits(user_id, action, at);

-- ============================================================================
-- 2. LOCK DOWN THE OLD PRIVILEGED FUNCTIONS
-- ============================================================================
-- These moved money and stock with no authorisation check and were callable by
-- anyone holding the public anon key.

REVOKE ALL ON FUNCTION public.credit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.debit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decrement_stock(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_stock(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.debit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.decrement_stock(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.increment_stock(UUID, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.transition_product_status(p_product_id UUID, p_new_status TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_current TEXT;
  v_vendor UUID;
BEGIN
  SELECT product_status, vendor_id INTO v_current, v_vendor FROM public.products WHERE id = p_product_id;
  IF v_current IS NULL THEN
    RAISE EXCEPTION 'Product % not found', p_product_id;
  END IF;

  IF NOT public.is_admin() THEN
    IF v_vendor IS NULL OR v_vendor IS DISTINCT FROM public.get_approved_vendor_id(auth.uid())
       OR p_new_status NOT IN ('draft','pending','unpublished') OR v_current = 'suspended' THEN
      RAISE EXCEPTION 'Not authorised to change this product';
    END IF;
  END IF;

  IF v_current IN ('approved','published')
     AND p_new_status IN ('draft','pending','qc_changes_requested','qc_rejected') THEN
    RAISE EXCEPTION 'Cannot move product from % back to %', v_current, p_new_status;
  END IF;

  UPDATE public.products SET product_status = p_new_status, updated_at = now() WHERE id = p_product_id;

  IF p_new_status = 'published' THEN
    UPDATE public.products SET is_active = TRUE, approval_status = 'approved' WHERE id = p_product_id;
  ELSIF p_new_status IN ('unpublished','suspended') THEN
    UPDATE public.products SET is_active = FALSE WHERE id = p_product_id;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.transition_product_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transition_product_status(UUID, TEXT) TO authenticated;

-- Only staff and sellers write audit entries; sellers only about products.
CREATE OR REPLACE FUNCTION public.create_audit_log(
  p_action TEXT, p_entity_type TEXT, p_entity_id TEXT,
  p_old_value TEXT DEFAULT NULL, p_new_value TEXT DEFAULT NULL, p_metadata TEXT DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email TEXT;
  v_role TEXT;
BEGIN
  SELECT email, role INTO v_email, v_role FROM public.profiles WHERE id = auth.uid();
  IF v_role IS DISTINCT FROM 'admin'
     AND NOT (public.get_approved_vendor_id(auth.uid()) IS NOT NULL AND p_action LIKE 'product.%') THEN
    RETURN;
  END IF;
  INSERT INTO public.audit_logs
    (actor_id, actor_email, actor_role, action, entity_type, entity_id, old_value, new_value, metadata)
  VALUES
    (auth.uid(), v_email, v_role, p_action, p_entity_type, p_entity_id,
     p_old_value::JSONB, p_new_value::JSONB, p_metadata::JSONB);
END $$;
REVOKE ALL ON FUNCTION public.create_audit_log(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_audit_log(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ============================================================================
-- 3. FIELD PROTECTION TRIGGERS
-- ============================================================================
-- auth.uid() IS NULL means the SQL editor or the service role: trusted.

CREATE OR REPLACE FUNCTION public.protect_profile_role_field()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.role = 'admin' AND EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
    NEW.role := CASE WHEN TG_OP = 'UPDATE' THEN OLD.role ELSE 'user' END;
  END IF;
  -- The stored email is used by admins to find accounts; it must be the real one.
  NEW.email := COALESCE((SELECT u.email FROM auth.users u WHERE u.id = NEW.id), NEW.email);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.protect_vendor_admin_fields()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.commission_rate := 10.00;
    NEW.is_deleted := FALSE;
    NEW.avg_rating := 0;
    NEW.review_count := 0;
    NEW.fulfillment_rate := 0;
    NEW.cancellation_rate := 0;
    NEW.reputation_score := 0;
  ELSE
    -- A rejected applicant may resubmit.
    IF NOT (OLD.status = 'rejected' AND NEW.status = 'pending') THEN
      NEW.status := OLD.status;
    END IF;
    NEW.user_id := OLD.user_id;
    NEW.commission_rate := OLD.commission_rate;
    NEW.is_deleted := OLD.is_deleted;
    NEW.avg_rating := OLD.avg_rating;
    NEW.review_count := OLD.review_count;
    NEW.fulfillment_rate := OLD.fulfillment_rate;
    NEW.cancellation_rate := OLD.cancellation_rate;
    NEW.reputation_score := OLD.reputation_score;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_protect_vendor_admin_fields ON public.vendors;
CREATE TRIGGER trg_protect_vendor_admin_fields
  BEFORE INSERT OR UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_admin_fields();

CREATE OR REPLACE FUNCTION public.protect_product_approval_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.approval_status := 'pending';
    NEW.is_featured := FALSE;
    NEW.is_deleted := FALSE;
    IF NEW.product_status NOT IN ('draft','pending','unpublished') THEN
      NEW.product_status := 'pending';
    END IF;
  ELSE
    NEW.approval_status := OLD.approval_status;
    NEW.vendor_id := OLD.vendor_id;
    NEW.is_featured := OLD.is_featured;
    NEW.is_deleted := OLD.is_deleted;
    IF NEW.product_status IS DISTINCT FROM OLD.product_status
       AND (OLD.product_status = 'suspended' OR NEW.product_status NOT IN ('draft','pending','unpublished')) THEN
      NEW.product_status := OLD.product_status;
    END IF;
    IF OLD.product_status = 'suspended' THEN
      NEW.is_active := OLD.is_active;
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- Clients can no longer UPDATE orders/suborders at all, so these two triggers
-- would only interfere with the server functions below.
DROP TRIGGER IF EXISTS trg_protect_order_customer_updates ON public.orders;
DROP TRIGGER IF EXISTS trg_protect_suborder_financial_fields ON public.suborders;

-- Moderation flags belong to admins; review posting is rate limited.
CREATE OR REPLACE FUNCTION public.protect_review_fields()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_hidden := FALSE;
    NEW.is_flagged := FALSE;
    IF (SELECT count(*) FROM public.reviews
        WHERE user_id = auth.uid() AND created_at > now() - interval '10 minutes') >= 5 THEN
      RAISE EXCEPTION 'Rate limit: too many reviews, please wait a few minutes';
    END IF;
  ELSE
    NEW.is_hidden := OLD.is_hidden;
    NEW.is_flagged := OLD.is_flagged;
    NEW.product_id := OLD.product_id;
    NEW.user_id := OLD.user_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_protect_review_fields ON public.reviews;
CREATE TRIGGER trg_protect_review_fields
  BEFORE INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.protect_review_fields();

-- ============================================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================================

-- 4.1 Orders: read-only for participants; written by functions ---------------
DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
DROP POLICY IF EXISTS "orders_update_own_or_admin" ON public.orders;
DROP POLICY IF EXISTS "orders_admin_update" ON public.orders;
CREATE POLICY "orders_admin_update" ON public.orders FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "orders_vendor_select" ON public.orders;
CREATE POLICY "orders_vendor_select" ON public.orders FOR SELECT TO authenticated
  USING (public.vendor_on_order(id));

DROP POLICY IF EXISTS "suborders_vendor_update_own" ON public.suborders;
DROP POLICY IF EXISTS "suborders_insert_own_order" ON public.suborders;
DROP POLICY IF EXISTS "suborders_customer_select" ON public.suborders;
CREATE POLICY "suborders_customer_select" ON public.suborders FOR SELECT TO authenticated
  USING (public.owns_order(order_id));

DROP POLICY IF EXISTS "order_items_insert_own_order" ON public.order_items;
DROP POLICY IF EXISTS "order_items_select_own_or_vendor_or_admin" ON public.order_items;
CREATE POLICY "order_items_select_own_or_vendor_or_admin" ON public.order_items FOR SELECT TO authenticated
  USING (public.owns_order(order_id) OR vendor_id = public.get_vendor_id(auth.uid()) OR public.is_admin());

-- 4.2 Profiles: deleting a profile row would orphan the account ---------------
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;

-- 4.3 Vendors: KYC columns are not public -------------------------------------
REVOKE SELECT ON public.vendors FROM anon, authenticated;
GRANT SELECT (
  id, user_id, store_name, slug, description, logo_url, banner_url, phone, address, location,
  status, is_deleted, delivery_areas, delivery_charge, free_delivery_threshold,
  estimated_delivery_time, self_delivery_confirmed, avg_rating, review_count, created_at, updated_at
) ON public.vendors TO anon, authenticated;

-- Full record, for the store owner and admins only.
CREATE OR REPLACE FUNCTION public.vendor_records(p_vendor_id UUID DEFAULT NULL, p_user_id UUID DEFAULT NULL)
RETURNS SETOF public.vendors LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.vendors v
  WHERE (public.is_admin() OR v.user_id = auth.uid())
    AND (p_vendor_id IS NULL OR v.id = p_vendor_id)
    AND (p_user_id IS NULL OR v.user_id = p_user_id)
$$;
REVOKE ALL ON FUNCTION public.vendor_records(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vendor_records(UUID, UUID) TO authenticated;

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products FOR SELECT TO anon, authenticated
  USING (
    is_active = true AND is_deleted = false AND approval_status = 'approved'
    AND (vendor_id IS NULL OR vendor_id IN (SELECT id FROM public.vendors WHERE status = 'approved'))
  );
-- Buyers keep seeing what they bought after a product is delisted.
CREATE OR REPLACE FUNCTION public.has_ordered_product(p_product_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.order_items oi JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.product_id = p_product_id AND o.user_id = auth.uid()
  )
$$;
DROP POLICY IF EXISTS "products_buyer_read_ordered" ON public.products;
CREATE POLICY "products_buyer_read_ordered" ON public.products FOR SELECT TO authenticated
  USING (public.has_ordered_product(id));

-- 4.4 Reviews and replies -----------------------------------------------------
DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT TO anon, authenticated
  USING (NOT is_hidden OR user_id = auth.uid() OR public.check_admin_role(auth.uid()));
DROP POLICY IF EXISTS "reviews_admin_update" ON public.reviews;
CREATE POLICY "reviews_admin_update" ON public.reviews FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "review_replies_vendor_insert" ON public.review_replies;
CREATE POLICY "review_replies_vendor_insert" ON public.review_replies FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND vendor_id = public.get_approved_vendor_id(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.reviews r JOIN public.products p ON p.id = r.product_id
      WHERE r.id = review_id AND p.vendor_id = review_replies.vendor_id
    )
  );
DROP POLICY IF EXISTS "review_replies_own_update" ON public.review_replies;
CREATE POLICY "review_replies_own_update" ON public.review_replies FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "review_replies_own_delete" ON public.review_replies;
CREATE POLICY "review_replies_own_delete" ON public.review_replies FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

-- 4.5 Notifications: no writing into other people's inboxes -------------------
DROP POLICY IF EXISTS "notifications_insert_system" ON public.notifications;
CREATE POLICY "notifications_insert_system" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 4.6 Seller self-service reads that had no policy at all ---------------------
DROP POLICY IF EXISTS "payouts_vendor_read_own" ON public.payouts;
CREATE POLICY "payouts_vendor_read_own" ON public.payouts FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "finance_vendor_read_own" ON public.financial_ledger;
CREATE POLICY "finance_vendor_read_own" ON public.financial_ledger FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "seller_promotions_vendor_read_own" ON public.seller_promotions;
CREATE POLICY "seller_promotions_vendor_read_own" ON public.seller_promotions FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "seller_verifications_vendor_read_own" ON public.seller_verifications;
CREATE POLICY "seller_verifications_vendor_read_own" ON public.seller_verifications FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "category_requests_vendor_read_own" ON public.category_requests;
CREATE POLICY "category_requests_vendor_read_own" ON public.category_requests FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));
DROP POLICY IF EXISTS "product_qc_vendor_read_own" ON public.product_quality_checks;
CREATE POLICY "product_qc_vendor_read_own" ON public.product_quality_checks FOR SELECT TO authenticated
  USING (submitted_by = auth.uid());

DROP POLICY IF EXISTS "seller_documents_vendor_insert" ON public.seller_documents;
CREATE POLICY "seller_documents_vendor_insert" ON public.seller_documents FOR INSERT TO authenticated
  WITH CHECK (vendor_id = public.get_vendor_id(auth.uid()) AND status = 'pending');
DROP POLICY IF EXISTS "seller_documents_vendor_update" ON public.seller_documents;
CREATE POLICY "seller_documents_vendor_update" ON public.seller_documents FOR UPDATE TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()) AND status = 'pending')
  WITH CHECK (vendor_id = public.get_vendor_id(auth.uid()) AND status = 'pending');

CREATE OR REPLACE FUNCTION public.refresh_seller_verification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pan BOOLEAN; v_vat BOOLEAN; v_biz BOOLEAN; v_overall TEXT;
BEGIN
  SELECT COALESCE(bool_or(document_type = 'pan' AND status = 'approved'), FALSE),
         COALESCE(bool_or(document_type = 'vat' AND status = 'approved'), FALSE),
         COALESCE(bool_or(document_type = 'business_registration' AND status = 'approved'), FALSE)
    INTO v_pan, v_vat, v_biz
    FROM public.seller_documents WHERE vendor_id = NEW.vendor_id;
  v_overall := CASE WHEN v_pan AND v_biz THEN 'verified'
                    WHEN v_pan OR v_vat OR v_biz THEN 'partial'
                    ELSE 'unverified' END;
  INSERT INTO public.seller_verifications
    (vendor_id, pan_verified, vat_verified, business_verified, overall_status, verified_at)
  VALUES (NEW.vendor_id, v_pan, v_vat, v_biz, v_overall, CASE WHEN v_overall = 'verified' THEN now() END)
  ON CONFLICT (vendor_id) DO UPDATE SET
    pan_verified = v_pan, vat_verified = v_vat, business_verified = v_biz,
    overall_status = v_overall,
    verified_at = CASE WHEN v_overall = 'verified' THEN now() END,
    updated_at = now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_refresh_seller_verification ON public.seller_documents;
CREATE TRIGGER trg_refresh_seller_verification
  AFTER INSERT OR UPDATE ON public.seller_documents
  FOR EACH ROW EXECUTE FUNCTION public.refresh_seller_verification();

-- 4.7 Promo codes: not enumerable; admins manage them -------------------------
DROP POLICY IF EXISTS "promo_codes_public_read" ON public.promo_codes;
DROP POLICY IF EXISTS "promo_codes_admin_all" ON public.promo_codes;
CREATE POLICY "promo_codes_admin_all" ON public.promo_codes FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4.8 New tables --------------------------------------------------------------
ALTER TABLE public.payments               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits            ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_read" ON public.payments;
CREATE POLICY "payments_read" ON public.payments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "return_requests_read" ON public.return_requests;
CREATE POLICY "return_requests_read" ON public.return_requests FOR SELECT TO authenticated
  USING (public.owns_order(order_id) OR public.is_admin() OR EXISTS (
    SELECT 1 FROM public.suborders s
    WHERE s.id = return_requests.suborder_id AND s.vendor_id = public.get_vendor_id(auth.uid())));

DROP POLICY IF EXISTS "addresses_own" ON public.addresses;
CREATE POLICY "addresses_own" ON public.addresses FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "newsletter_admin_read" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_admin_read" ON public.newsletter_subscribers FOR SELECT TO authenticated
  USING (public.is_admin());

REVOKE ALL ON public.payments, public.return_requests, public.addresses,
  public.newsletter_subscribers, public.rate_limits FROM anon, authenticated;
GRANT SELECT ON public.payments, public.return_requests, public.newsletter_subscribers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.payments, public.return_requests, public.addresses,
  public.newsletter_subscribers, public.rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.addresses_guard()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM public.addresses WHERE user_id = NEW.user_id) >= 10 THEN
      RAISE EXCEPTION 'You can save up to 10 addresses';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.addresses WHERE user_id = NEW.user_id) THEN
      NEW.is_default := TRUE;
    END IF;
  END IF;
  IF NEW.is_default THEN
    UPDATE public.addresses SET is_default = FALSE
    WHERE user_id = NEW.user_id AND id <> NEW.id AND is_default;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_addresses_guard ON public.addresses;
CREATE TRIGGER trg_addresses_guard BEFORE INSERT OR UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.addresses_guard();

-- 4.9 Order chat --------------------------------------------------------------
DROP POLICY IF EXISTS "order_messages_insert_own" ON public.order_messages;
CREATE POLICY "order_messages_insert_own" ON public.order_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.suborders s
                WHERE s.order_id = order_messages.order_id AND s.vendor_id = order_messages.vendor_id)
    AND (
      (sender_role = 'buyer' AND public.owns_order(order_id))
      OR (sender_role = 'vendor' AND vendor_id = public.get_vendor_id(auth.uid()))
      OR (sender_role = 'admin' AND public.is_admin())
    )
  );
-- Recipients must be able to mark messages read (and nothing else).
DROP POLICY IF EXISTS "order_messages_update_own" ON public.order_messages;
DROP POLICY IF EXISTS "order_messages_update_participant" ON public.order_messages;
CREATE POLICY "order_messages_update_participant" ON public.order_messages FOR UPDATE TO authenticated
  USING (public.owns_order(order_id) OR vendor_id = public.get_vendor_id(auth.uid()) OR public.is_admin())
  WITH CHECK (public.owns_order(order_id) OR vendor_id = public.get_vendor_id(auth.uid()) OR public.is_admin());

CREATE OR REPLACE FUNCTION public.order_messages_guard()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF NEW.body IS DISTINCT FROM OLD.body OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.sender_role IS DISTINCT FROM OLD.sender_role OR NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.vendor_id IS DISTINCT FROM OLD.vendor_id OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.attachments IS DISTINCT FROM OLD.attachments THEN
    RAISE EXCEPTION 'Messages cannot be edited';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_order_messages_guard ON public.order_messages;
CREATE TRIGGER trg_order_messages_guard BEFORE UPDATE ON public.order_messages
  FOR EACH ROW EXECUTE FUNCTION public.order_messages_guard();

CREATE OR REPLACE FUNCTION public.order_messages_notify()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_title TEXT := CASE WHEN NEW.sender_role = 'admin' THEN 'New message from support' ELSE 'New order message' END;
BEGIN
  IF (SELECT count(*) FROM public.order_messages
      WHERE sender_id = NEW.sender_id AND created_at > now() - interval '1 minute') > 30 THEN
    RAISE EXCEPTION 'Rate limit: you are sending messages too quickly';
  END IF;
  IF NEW.sender_role <> 'vendor' THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT v.user_id, v_title, left(NEW.body, 140), 'order', '/vendor'
    FROM public.vendors v WHERE v.id = NEW.vendor_id;
  END IF;
  IF NEW.sender_role <> 'buyer' THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT o.user_id, v_title, left(NEW.body, 140), 'order', '/orders/' || o.id
    FROM public.orders o WHERE o.id = NEW.order_id AND o.user_id IS NOT NULL;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_order_messages_notify ON public.order_messages;
CREATE TRIGGER trg_order_messages_notify AFTER INSERT ON public.order_messages
  FOR EACH ROW EXECUTE FUNCTION public.order_messages_notify();

-- 4.10 Private bucket for KYC documents ---------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('documents', 'documents', false, 5242880, ARRAY['application/pdf','image/png','image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "documents_owner_insert" ON storage.objects;
CREATE POLICY "documents_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "documents_owner_update" ON storage.objects;
CREATE POLICY "documents_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "documents_read" ON storage.objects;
CREATE POLICY "documents_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.check_admin_role(auth.uid())));

-- ============================================================================
-- 5. SERVER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.hit_rate_limit(p_action TEXT, p_max INTEGER, p_window INTERVAL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.rate_limits WHERE user_id = auth.uid() AND action = p_action AND at < now() - p_window;
  IF (SELECT count(*) FROM public.rate_limits WHERE user_id = auth.uid() AND action = p_action) >= p_max THEN
    RAISE EXCEPTION 'Too many attempts. Please wait a few minutes and try again.';
  END IF;
  INSERT INTO public.rate_limits (user_id, action) VALUES (auth.uid(), p_action);
END $$;
REVOKE ALL ON FUNCTION public.hit_rate_limit(TEXT, INTEGER, INTERVAL) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_admins(p_title TEXT, p_message TEXT, p_type TEXT, p_link TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  PERFORM public.hit_rate_limit('notify_admins', 20, interval '1 hour');
  INSERT INTO public.notifications (user_id, title, message, type, link)
  SELECT id, left(p_title, 120), left(p_message, 500), p_type, p_link
  FROM public.profiles WHERE role = 'admin';
END $$;
REVOKE ALL ON FUNCTION public.notify_admins(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notify_admins(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 5.1 Pricing -----------------------------------------------------------------
-- The single source of truth for what a cart costs. The cart page, the
-- checkout page and order placement all use it.
CREATE OR REPLACE FUNCTION public.compute_quote(p_user UUID, p_delivery_method TEXT, p_promo_code TEXT)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  g RECORD;
  v_promo public.promo_codes%ROWTYPE;
  v_groups JSONB := '[]'::jsonb;
  v_subtotal NUMERIC := 0;
  v_shipping NUMERIC := 0;
  v_charge NUMERIC;
  v_eligible NUMERIC := 0;
  v_discount NUMERIC := 0;
  v_tax NUMERIC;
  v_error TEXT;
  v_code TEXT := NULLIF(upper(trim(COALESCE(p_promo_code, ''))), '');
BEGIN
  FOR g IN
    SELECT p.vendor_id, v.store_name, v.delivery_charge, v.free_delivery_threshold,
           v.estimated_delivery_time, sum(p.price * c.quantity) AS subtotal
    FROM public.cart_items c
    JOIN public.products p ON p.id = c.product_id
    LEFT JOIN public.vendors v ON v.id = p.vendor_id
    WHERE c.user_id = p_user AND p.is_active
    GROUP BY p.vendor_id, v.store_name, v.delivery_charge, v.free_delivery_threshold, v.estimated_delivery_time
    ORDER BY p.vendor_id
  LOOP
    v_charge := CASE
      WHEN p_delivery_method = 'self_pickup' THEN 0
      WHEN p_delivery_method = 'express' THEN 250
      WHEN COALESCE(g.free_delivery_threshold, 0) > 0 AND g.subtotal >= g.free_delivery_threshold THEN 0
      WHEN COALESCE(g.delivery_charge, 0) > 0 THEN g.delivery_charge
      WHEN g.subtotal >= 5000 THEN 0
      ELSE 150
    END;
    v_subtotal := v_subtotal + g.subtotal;
    v_shipping := v_shipping + v_charge;
    v_groups := v_groups || jsonb_build_object(
      'vendor_id', g.vendor_id,
      'store_name', COALESCE(g.store_name, 'Tech Accessories Nepal'),
      'subtotal', g.subtotal,
      'shipping', v_charge,
      'estimated_delivery_time', g.estimated_delivery_time);
  END LOOP;

  IF v_code IS NOT NULL THEN
    SELECT * INTO v_promo FROM public.promo_codes WHERE upper(code) = v_code AND is_active;
    IF NOT FOUND THEN
      v_error := 'Invalid promo code';
    ELSIF v_promo.expires_at IS NOT NULL AND v_promo.expires_at < now() THEN
      v_error := 'This promo code has expired';
    ELSIF v_promo.max_uses IS NOT NULL AND v_promo.used_count >= v_promo.max_uses THEN
      v_error := 'This promo code has reached its usage limit';
    ELSE
      IF v_promo.vendor_id IS NULL THEN
        v_eligible := v_subtotal;
      ELSE
        SELECT COALESCE(sum((e->>'subtotal')::numeric), 0) INTO v_eligible
        FROM jsonb_array_elements(v_groups) e WHERE e->>'vendor_id' = v_promo.vendor_id::text;
      END IF;
      IF v_eligible <= 0 THEN
        v_error := 'This promo code does not apply to anything in your cart';
      ELSIF v_promo.min_order_amount IS NOT NULL AND v_eligible < v_promo.min_order_amount THEN
        v_error := 'Minimum order amount for this code is Rs. ' || round(v_promo.min_order_amount);
      ELSE
        v_discount := CASE WHEN v_promo.discount_type = 'percentage'
                           THEN v_eligible * v_promo.discount_value / 100
                           ELSE v_promo.discount_value END;
        v_discount := round(LEAST(GREATEST(v_discount, 0), v_eligible * 0.5));
      END IF;
    END IF;
  END IF;

  v_tax := round((v_subtotal - v_discount) * 0.13);
  RETURN jsonb_build_object(
    'groups', v_groups,
    'subtotal', v_subtotal,
    'shipping', v_shipping,
    'discount', v_discount,
    'tax', v_tax,
    'total', v_subtotal - v_discount + v_shipping + v_tax,
    'promo_error', v_error,
    'promo_id', CASE WHEN v_error IS NULL AND v_code IS NOT NULL THEN v_promo.id END,
    'promo_vendor_id', CASE WHEN v_error IS NULL AND v_code IS NOT NULL THEN v_promo.vendor_id END,
    'promo_code', CASE WHEN v_error IS NULL AND v_code IS NOT NULL THEN v_promo.code END);
END $$;
REVOKE ALL ON FUNCTION public.compute_quote(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.quote_order(p_delivery_method TEXT DEFAULT 'standard', p_promo_code TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NULLIF(trim(COALESCE(p_promo_code, '')), '') IS NOT NULL THEN
    PERFORM public.hit_rate_limit('promo', 60, interval '10 minutes');
  END IF;
  RETURN public.compute_quote(auth.uid(), p_delivery_method, p_promo_code);
END $$;
REVOKE ALL ON FUNCTION public.quote_order(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quote_order(TEXT, TEXT) TO authenticated;

-- 5.2 Place an order (one transaction: all of it happens, or none of it) -----
CREATE OR REPLACE FUNCTION public.place_order(
  p_shipping JSONB,
  p_payment_method TEXT DEFAULT 'cod',
  p_delivery_method TEXT DEFAULT 'standard',
  p_notes TEXT DEFAULT NULL,
  p_promo_code TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_quote JSONB;
  v_order UUID;
  v_suborder UUID;
  v_problem TEXT;
  v_lines INTEGER;
  v_rate NUMERIC;
  v_sub_discount NUMERIC;
  g JSONB;
  v_vendor UUID;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'You must be signed in to place an order.'; END IF;
  IF (SELECT email_confirmed_at FROM auth.users WHERE id = v_uid) IS NULL THEN
    RAISE EXCEPTION 'Please verify your email address before ordering.';
  END IF;
  IF p_payment_method NOT IN ('cod','esewa','khalti') THEN
    RAISE EXCEPTION 'This payment method is not available';
  END IF;
  IF p_delivery_method NOT IN ('standard','express','self_pickup') THEN
    RAISE EXCEPTION 'Unknown delivery method';
  END IF;
  IF char_length(trim(COALESCE(p_shipping->>'full_name',''))) < 2
     OR char_length(trim(COALESCE(p_shipping->>'phone',''))) < 7
     OR char_length(trim(COALESCE(p_shipping->>'address',''))) < 5
     OR char_length(trim(COALESCE(p_shipping->>'city',''))) < 2
     OR char_length(p_shipping::text) > 2000 THEN
    RAISE EXCEPTION 'Please complete the delivery address';
  END IF;

  -- Serialise concurrent submits from the same buyer (double clicks).
  PERFORM pg_advisory_xact_lock(hashtext('place_order:' || v_uid::text));
  PERFORM public.hit_rate_limit('place_order', 5, interval '10 minutes');

  PERFORM 1 FROM public.products
  WHERE id IN (SELECT product_id FROM public.cart_items WHERE user_id = v_uid)
  ORDER BY id FOR UPDATE;

  SELECT count(*) INTO v_lines FROM public.cart_items WHERE user_id = v_uid;
  IF v_lines = 0 THEN RAISE EXCEPTION 'No items in cart.'; END IF;

  SELECT p.name INTO v_problem
  FROM public.cart_items c
  JOIN public.products p ON p.id = c.product_id
  LEFT JOIN public.vendors v ON v.id = p.vendor_id
  WHERE c.user_id = v_uid
    AND (NOT p.is_active OR p.is_deleted OR p.approval_status <> 'approved'
         OR (p.vendor_id IS NOT NULL AND v.status <> 'approved'))
  LIMIT 1;
  IF v_problem IS NOT NULL THEN
    RAISE EXCEPTION '"%" is no longer available. Please remove it from your cart.', v_problem;
  END IF;

  SELECT format('"%s" has only %s in stock. Please update your cart.', p.name, p.stock_quantity)
    INTO v_problem
  FROM public.cart_items c JOIN public.products p ON p.id = c.product_id
  WHERE c.user_id = v_uid
  GROUP BY p.id, p.name, p.stock_quantity
  HAVING sum(c.quantity) > p.stock_quantity
  LIMIT 1;
  IF v_problem IS NOT NULL THEN RAISE EXCEPTION '%', v_problem; END IF;

  PERFORM 1 FROM public.promo_codes
  WHERE upper(code) = upper(trim(COALESCE(p_promo_code, ''))) FOR UPDATE;
  v_quote := public.compute_quote(v_uid, p_delivery_method, p_promo_code);
  IF v_quote->>'promo_error' IS NOT NULL THEN
    RAISE EXCEPTION '%', v_quote->>'promo_error';
  END IF;

  INSERT INTO public.orders (
    user_id, total_amount, subtotal, shipping_cost, tax_amount, discount_amount,
    status, payment_method, payment_status, delivery_method, notes, shipping_address,
    promo_code_id, promo_code
  ) VALUES (
    v_uid, (v_quote->>'total')::numeric, (v_quote->>'subtotal')::numeric,
    (v_quote->>'shipping')::numeric, (v_quote->>'tax')::numeric, (v_quote->>'discount')::numeric,
    'pending', p_payment_method, 'pending', p_delivery_method,
    left(NULLIF(p_notes, ''), 500), p_shipping,
    (v_quote->>'promo_id')::uuid, v_quote->>'promo_code'
  ) RETURNING id INTO v_order;

  FOR g IN SELECT * FROM jsonb_array_elements(v_quote->'groups') LOOP
    v_vendor := (g->>'vendor_id')::uuid;
    v_suborder := NULL;

    IF v_vendor IS NOT NULL THEN
      SELECT commission_rate INTO v_rate FROM public.seller_promotions
      WHERE vendor_id = v_vendor AND status = 'active' AND start_date <= now() AND end_date > now()
      ORDER BY created_at DESC LIMIT 1;
      IF v_rate IS NULL THEN
        SELECT commission_rate INTO v_rate FROM public.vendors WHERE id = v_vendor;
      END IF;
      v_sub_discount := CASE WHEN v_quote->>'promo_vendor_id' = v_vendor::text
                             THEN (v_quote->>'discount')::numeric ELSE 0 END;

      INSERT INTO public.suborders (
        order_id, vendor_id, subtotal, discount_amount, commission_rate, commission_amount,
        delivery_charge, estimated_delivery_time
      ) VALUES (
        v_order, v_vendor, (g->>'subtotal')::numeric, v_sub_discount, v_rate,
        round(((g->>'subtotal')::numeric - v_sub_discount) * v_rate / 100),
        (g->>'shipping')::numeric, g->>'estimated_delivery_time'
      ) RETURNING id INTO v_suborder;

      INSERT INTO public.notifications (user_id, title, message, type, link)
      SELECT user_id, 'New order received', 'You have a new order. Please review and accept it.', 'order', '/vendor'
      FROM public.vendors WHERE id = v_vendor;
    END IF;

    INSERT INTO public.order_items (order_id, product_id, vendor_id, suborder_id, quantity, price, variant_selections)
    SELECT v_order, p.id, p.vendor_id, v_suborder, c.quantity, p.price, c.variant_selections
    FROM public.cart_items c JOIN public.products p ON p.id = c.product_id
    WHERE c.user_id = v_uid AND p.vendor_id IS NOT DISTINCT FROM v_vendor;
  END LOOP;

  UPDATE public.products p SET stock_quantity = p.stock_quantity - q.qty, updated_at = now()
  FROM (SELECT product_id, sum(quantity) AS qty FROM public.cart_items WHERE user_id = v_uid GROUP BY product_id) q
  WHERE p.id = q.product_id;

  IF v_quote->>'promo_id' IS NOT NULL THEN
    UPDATE public.promo_codes SET used_count = used_count + 1, updated_at = now()
    WHERE id = (v_quote->>'promo_id')::uuid;
  END IF;

  INSERT INTO public.order_events (order_id, event_type, new_status, actor_id, notes, metadata)
  VALUES (v_order, 'order_placed', 'pending', v_uid,
          format('%s item(s) from %s seller(s)', v_lines, jsonb_array_length(v_quote->'groups')),
          v_quote - 'groups');

  INSERT INTO public.notifications (user_id, title, message, type, link)
  VALUES (v_uid, 'Order placed', 'We have received your order.', 'order', '/orders/' || v_order);

  DELETE FROM public.cart_items WHERE user_id = v_uid;

  RETURN jsonb_build_object('order_id', v_order, 'total', (v_quote->>'total')::numeric);
END $$;
REVOKE ALL ON FUNCTION public.place_order(JSONB, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(JSONB, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 5.3 Fulfilment --------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_suborder_transition(p_from TEXT, p_to TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_from
    WHEN 'pending'            THEN p_to IN ('accepted','cancelled')
    WHEN 'accepted'           THEN p_to IN ('processing','cancelled')
    WHEN 'processing'         THEN p_to IN ('ready_for_delivery','cancelled')
    WHEN 'ready_for_delivery' THEN p_to IN ('out_for_delivery','cancelled')
    WHEN 'out_for_delivery'   THEN p_to IN ('delivered','cancelled')
    WHEN 'delivered'          THEN p_to IN ('returned')
    WHEN 'returned'           THEN p_to IN ('refunded')
    ELSE FALSE
  END
$$;

CREATE OR REPLACE FUNCTION public.validate_order_transition(p_from TEXT, p_to TEXT)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_from
    WHEN 'pending'             THEN p_to IN ('confirmed','cancelled')
    WHEN 'confirmed'           THEN p_to IN ('processing','cancelled')
    WHEN 'processing'          THEN p_to IN ('partially_shipped','shipped','cancelled')
    WHEN 'partially_shipped'   THEN p_to IN ('shipped','cancelled')
    WHEN 'shipped'             THEN p_to IN ('partially_delivered','delivered','cancelled')
    WHEN 'partially_delivered' THEN p_to IN ('delivered','cancelled')
    WHEN 'delivered'           THEN p_to IN ('completed','returned','cancelled')
    WHEN 'returned'            THEN p_to IN ('refunded')
    ELSE FALSE
  END
$$;

-- Credit the seller once, when their part of an order is delivered.
CREATE OR REPLACE FUNCTION public.settle_suborder(p_suborder UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.suborders%ROWTYPE;
BEGIN
  SELECT * INTO s FROM public.suborders WHERE id = p_suborder;
  IF EXISTS (SELECT 1 FROM public.financial_ledger WHERE suborder_id = p_suborder AND type = 'sale') THEN
    RETURN;
  END IF;
  IF s.subtotal - s.discount_amount + s.delivery_charge <= 0 THEN RETURN; END IF;
  PERFORM public.credit_vendor_wallet(s.vendor_id, s.subtotal - s.discount_amount + s.delivery_charge,
    s.order_id, s.id, 'Sale', 'sale', NULL);
  IF s.commission_amount > 0 THEN
    PERFORM public.debit_vendor_wallet(s.vendor_id, s.commission_amount,
      s.order_id, s.id, 'Platform commission', 'commission', NULL);
  END IF;
END $$;

-- Take it back on refund. The balance may go negative if already paid out.
CREATE OR REPLACE FUNCTION public.reverse_suborder(p_suborder UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.suborders%ROWTYPE;
  v_gross NUMERIC;
  v_balance NUMERIC;
BEGIN
  SELECT * INTO s FROM public.suborders WHERE id = p_suborder;
  IF NOT EXISTS (SELECT 1 FROM public.financial_ledger WHERE suborder_id = p_suborder AND type = 'sale')
     OR EXISTS (SELECT 1 FROM public.financial_ledger WHERE suborder_id = p_suborder AND type = 'refund') THEN
    RETURN;
  END IF;
  v_gross := s.subtotal - s.discount_amount + s.delivery_charge;
  UPDATE public.seller_wallets SET
    balance = balance - (v_gross - s.commission_amount),
    total_earned = total_earned - v_gross,
    total_commission_paid = total_commission_paid - s.commission_amount,
    updated_at = now()
  WHERE vendor_id = s.vendor_id
  RETURNING balance INTO v_balance;
  INSERT INTO public.financial_ledger (vendor_id, order_id, suborder_id, type, amount, balance_after, description)
  VALUES (s.vendor_id, s.order_id, s.id, 'refund', -(v_gross - s.commission_amount), v_balance, 'Refunded order');
END $$;

CREATE OR REPLACE FUNCTION public.restock_suborder(p_order UUID, p_suborder UUID)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.products p SET stock_quantity = p.stock_quantity + q.qty, updated_at = now()
  FROM (SELECT product_id, sum(quantity) AS qty FROM public.order_items
        WHERE order_id = p_order AND suborder_id IS NOT DISTINCT FROM p_suborder
        GROUP BY product_id) q
  WHERE p.id = q.product_id
$$;

-- What the buyer actually paid for one seller's part, including VAT.
CREATE OR REPLACE FUNCTION public.suborder_refund_amount(p_suborder UUID)
RETURNS NUMERIC LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT round((s.subtotal - CASE
             WHEN s.discount_amount > 0 THEN s.discount_amount
             WHEN EXISTS (SELECT 1 FROM public.suborders x WHERE x.order_id = o.id AND x.discount_amount > 0) THEN 0
             WHEN o.subtotal > 0 THEN round(o.discount_amount * s.subtotal / o.subtotal)
             ELSE 0 END) * 1.13) + s.delivery_charge
  FROM public.suborders s JOIN public.orders o ON o.id = s.order_id
  WHERE s.id = p_suborder
$$;

-- Keep the buyer-facing order status in step with what the sellers have done.
CREATE OR REPLACE FUNCTION public.sync_order_status(p_order UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n_all INTEGER; n_active INTEGER; n_refunded INTEGER; n_returned INTEGER; n_done INTEGER;
  n_shipped INTEGER; n_working INTEGER; n_accepted INTEGER;
  v_platform BOOLEAN;
  o public.orders%ROWTYPE;
  v_status TEXT;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  SELECT count(*),
         count(*) FILTER (WHERE status <> 'cancelled'),
         count(*) FILTER (WHERE status = 'refunded'),
         count(*) FILTER (WHERE status IN ('returned','refunded')),
         count(*) FILTER (WHERE status IN ('delivered','returned','refunded')),
         count(*) FILTER (WHERE status = 'out_for_delivery'),
         count(*) FILTER (WHERE status IN ('processing','ready_for_delivery')),
         count(*) FILTER (WHERE status = 'accepted')
    INTO n_all, n_active, n_refunded, n_returned, n_done, n_shipped, n_working, n_accepted
    FROM public.suborders WHERE order_id = p_order;
  IF n_all = 0 THEN RETURN; END IF;
  v_platform := EXISTS (SELECT 1 FROM public.order_items WHERE order_id = p_order AND suborder_id IS NULL);

  v_status := CASE
    WHEN n_active = 0 AND NOT v_platform THEN 'cancelled'
    WHEN n_active = 0 THEN o.status
    WHEN n_refunded = n_active AND NOT v_platform THEN 'refunded'
    WHEN n_returned = n_active AND NOT v_platform THEN 'returned'
    WHEN n_done = n_active AND NOT v_platform THEN
      CASE WHEN o.status = 'completed' THEN 'completed' ELSE 'delivered' END
    WHEN n_done > 0 THEN 'partially_delivered'
    WHEN n_shipped = n_active AND NOT v_platform THEN 'shipped'
    WHEN n_shipped > 0 THEN 'partially_shipped'
    WHEN n_working > 0 THEN 'processing'
    WHEN n_accepted > 0 THEN 'confirmed'
    ELSE o.status
  END;

  UPDATE public.orders SET
    status = v_status,
    payment_status = CASE
      WHEN v_status = 'delivered' AND payment_method = 'cod' AND payment_status = 'pending' THEN 'paid'
      WHEN v_status = 'cancelled' AND payment_status = 'pending' THEN 'cancelled'
      ELSE payment_status END,
    updated_at = now()
  WHERE id = p_order;
END $$;

CREATE OR REPLACE FUNCTION public.apply_suborder_status(
  p_suborder UUID, p_new TEXT, p_notes TEXT, p_tracking TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.suborders%ROWTYPE;
BEGIN
  SELECT * INTO s FROM public.suborders WHERE id = p_suborder FOR UPDATE;
  UPDATE public.suborders SET
    status = p_new,
    tracking_number = COALESCE(NULLIF(left(p_tracking, 100), ''), tracking_number),
    delivered_at = CASE WHEN p_new = 'delivered' THEN now() ELSE delivered_at END,
    updated_at = now()
  WHERE id = p_suborder;

  IF p_new = 'delivered' THEN
    PERFORM public.settle_suborder(p_suborder);
  ELSIF p_new = 'cancelled' THEN
    PERFORM public.restock_suborder(s.order_id, p_suborder);
  ELSIF p_new = 'refunded' THEN
    PERFORM public.reverse_suborder(p_suborder);
  END IF;

  INSERT INTO public.order_events (order_id, suborder_id, event_type, old_status, new_status, actor_id, notes, metadata)
  VALUES (s.order_id, p_suborder, 'suborder_status_changed', s.status, p_new, auth.uid(), left(p_notes, 500),
          CASE WHEN NULLIF(p_tracking, '') IS NOT NULL THEN jsonb_build_object('tracking_number', p_tracking) END);
END $$;

CREATE OR REPLACE FUNCTION public.advance_suborder_status(
  p_suborder_id UUID, p_new_status TEXT, p_notes TEXT DEFAULT NULL, p_tracking TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.suborders%ROWTYPE;
  o public.orders%ROWTYPE;
  v_admin BOOLEAN := public.is_admin();
BEGIN
  SELECT * INTO s FROM public.suborders WHERE id = p_suborder_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF NOT v_admin AND s.vendor_id IS DISTINCT FROM public.get_vendor_id(auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized to update this order';
  END IF;
  IF NOT public.validate_suborder_transition(s.status, p_new_status) THEN
    RAISE EXCEPTION 'Cannot move from "%" to "%"', s.status, p_new_status;
  END IF;
  IF NOT v_admin AND p_new_status IN ('returned','refunded') THEN
    RAISE EXCEPTION 'Returns and refunds are handled by the platform';
  END IF;
  SELECT * INTO o FROM public.orders WHERE id = s.order_id;
  IF p_new_status <> 'cancelled' AND o.payment_method IN ('esewa','khalti','stripe')
     AND o.payment_status NOT IN ('paid','partially_refunded','refunded') THEN
    RAISE EXCEPTION 'This order has not been paid yet';
  END IF;

  PERFORM public.apply_suborder_status(p_suborder_id, p_new_status, p_notes, p_tracking);

  IF p_new_status = 'cancelled' AND o.payment_status = 'paid' THEN
    INSERT INTO public.return_requests (order_id, suborder_id, user_id, kind, reason, refund_amount)
    VALUES (s.order_id, s.id, o.user_id, 'cancellation',
            COALESCE(NULLIF(p_notes, ''), 'Cancelled by seller'), public.suborder_refund_amount(s.id))
    ON CONFLICT DO NOTHING;
  END IF;

  PERFORM public.sync_order_status(s.order_id);

  IF o.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    VALUES (o.user_id, 'Order status updated',
            'Part of your order is now: ' || replace(p_new_status, '_', ' '), 'order', '/orders/' || s.order_id);
  END IF;
  RETURN jsonb_build_object('order_id', s.order_id, 'buyer_id', o.user_id, 'status', p_new_status);
END $$;
REVOKE ALL ON FUNCTION public.advance_suborder_status(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.advance_suborder_status(UUID, TEXT, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.apply_order_cancellation(p_order UUID, p_reason TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders%ROWTYPE;
  s RECORD;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  FOR s IN SELECT id, vendor_id FROM public.suborders
           WHERE order_id = p_order AND status IN ('pending','accepted','processing','ready_for_delivery','out_for_delivery')
  LOOP
    PERFORM public.apply_suborder_status(s.id, 'cancelled', p_reason, NULL);
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT user_id, 'Order cancelled', 'An order for your store was cancelled.', 'order', '/vendor'
    FROM public.vendors WHERE id = s.vendor_id;
  END LOOP;
  PERFORM public.restock_suborder(p_order, NULL);

  UPDATE public.orders SET
    status = 'cancelled',
    payment_status = CASE WHEN payment_status IN ('pending','processing') THEN 'cancelled' ELSE payment_status END,
    updated_at = now()
  WHERE id = p_order;

  IF o.promo_code_id IS NOT NULL THEN
    UPDATE public.promo_codes SET used_count = GREATEST(used_count - 1, 0) WHERE id = o.promo_code_id;
  END IF;

  IF o.payment_status = 'paid' AND o.payment_method <> 'cod' THEN
    INSERT INTO public.return_requests (order_id, user_id, kind, reason, refund_amount)
    VALUES (p_order, o.user_id, 'cancellation', COALESCE(NULLIF(p_reason, ''), 'Order cancelled'), o.total_amount);
    PERFORM public.notify_admins('Refund needed', 'A paid order was cancelled and needs a refund.', 'payment', '/admin');
  END IF;

  INSERT INTO public.order_events (order_id, event_type, old_status, new_status, actor_id, notes)
  VALUES (p_order, 'order_cancelled', o.status, 'cancelled', auth.uid(), left(p_reason, 500));
END $$;

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id UUID, p_reason TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR o.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.status NOT IN ('pending','confirmed') OR EXISTS (
       SELECT 1 FROM public.suborders WHERE order_id = p_order_id
       AND status NOT IN ('pending','accepted','cancelled')) THEN
    RAISE EXCEPTION 'This order is already being prepared and can no longer be cancelled';
  END IF;
  PERFORM public.apply_order_cancellation(p_order_id, p_reason);
END $$;
REVOKE ALL ON FUNCTION public.cancel_order(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_order_status(p_order_id UUID, p_status TEXT, p_notes TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders%ROWTYPE;
  s RECORD;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF NOT public.validate_order_transition(o.status, p_status) THEN
    RAISE EXCEPTION 'Cannot move from "%" to "%"', o.status, p_status;
  END IF;
  IF p_status = 'refunded' AND EXISTS (
       SELECT 1 FROM public.return_requests WHERE order_id = p_order_id AND status IN ('pending','approved')) THEN
    RAISE EXCEPTION 'Use the Returns tab to refund this order';
  END IF;

  IF p_status = 'cancelled' THEN
    IF EXISTS (SELECT 1 FROM public.suborders WHERE order_id = p_order_id AND status IN ('delivered','returned','refunded')) THEN
      RAISE EXCEPTION 'Delivered orders cannot be cancelled; use a return instead';
    END IF;
    PERFORM public.apply_order_cancellation(p_order_id, p_notes);
  ELSE
    IF p_status = 'delivered' THEN
      FOR s IN SELECT id FROM public.suborders WHERE order_id = p_order_id
               AND status IN ('pending','accepted','processing','ready_for_delivery','out_for_delivery') LOOP
        PERFORM public.apply_suborder_status(s.id, 'delivered', p_notes, NULL);
      END LOOP;
    ELSIF p_status = 'returned' THEN
      FOR s IN SELECT id FROM public.suborders WHERE order_id = p_order_id AND status = 'delivered' LOOP
        PERFORM public.apply_suborder_status(s.id, 'returned', p_notes, NULL);
      END LOOP;
    ELSIF p_status = 'refunded' THEN
      FOR s IN SELECT id FROM public.suborders WHERE order_id = p_order_id AND status = 'returned' LOOP
        PERFORM public.apply_suborder_status(s.id, 'refunded', p_notes, NULL);
      END LOOP;
    END IF;

    UPDATE public.orders SET
      status = p_status,
      payment_status = CASE
        WHEN p_status = 'delivered' AND payment_method = 'cod' AND payment_status = 'pending' THEN 'paid'
        WHEN p_status = 'refunded' THEN 'refunded'
        ELSE payment_status END,
      updated_at = now()
    WHERE id = p_order_id;

    INSERT INTO public.order_events (order_id, event_type, old_status, new_status, actor_id, notes)
    VALUES (p_order_id, 'order_status_changed', o.status, p_status, auth.uid(), left(p_notes, 500));
  END IF;

  IF o.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    VALUES (o.user_id, 'Order status updated', 'Your order is now: ' || replace(p_status, '_', ' '),
            'order', '/orders/' || p_order_id);
  END IF;
  RETURN jsonb_build_object('order_id', p_order_id, 'buyer_id', o.user_id, 'status', p_status);
END $$;
REVOKE ALL ON FUNCTION public.admin_set_order_status(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_order_status(UUID, TEXT, TEXT) TO authenticated;

-- 5.4 Returns and refunds ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_return(p_suborder_id UUID, p_reason TEXT, p_details TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s public.suborders%ROWTYPE;
  v_id UUID;
BEGIN
  SELECT * INTO s FROM public.suborders WHERE id = p_suborder_id FOR UPDATE;
  IF NOT FOUND OR NOT public.owns_order(s.order_id) THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN RAISE EXCEPTION 'Please choose a reason'; END IF;
  IF s.status <> 'delivered' THEN RAISE EXCEPTION 'Only delivered items can be returned'; END IF;
  IF COALESCE(s.delivered_at, s.updated_at) < now() - interval '7 days' THEN
    RAISE EXCEPTION 'The 7-day return window has closed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.return_requests WHERE suborder_id = p_suborder_id) THEN
    RAISE EXCEPTION 'A return has already been requested for these items';
  END IF;

  INSERT INTO public.return_requests (order_id, suborder_id, user_id, reason, details, refund_amount)
  VALUES (s.order_id, s.id, auth.uid(), left(trim(p_reason), 100), left(p_details, 1000),
          public.suborder_refund_amount(s.id))
  RETURNING id INTO v_id;

  INSERT INTO public.order_events (order_id, suborder_id, event_type, actor_id, notes)
  VALUES (s.order_id, s.id, 'return_requested', auth.uid(), left(trim(p_reason), 100));
  INSERT INTO public.notifications (user_id, title, message, type, link)
  SELECT user_id, 'Return requested', 'A buyer has asked to return an order.', 'order', '/vendor'
  FROM public.vendors WHERE id = s.vendor_id;
  PERFORM public.notify_admins('Return requested', 'A return request is waiting for review.', 'order', '/admin');
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.request_return(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_return(UUID, TEXT, TEXT) TO authenticated;

-- p_action: 'approve' | 'reject' | 'refund'. 'refund' records money already
-- sent back by hand (bank / wallet); p_reference is that transfer's ID.
CREATE OR REPLACE FUNCTION public.review_return(
  p_request_id UUID, p_action TEXT, p_notes TEXT DEFAULT NULL,
  p_reference TEXT DEFAULT NULL, p_restock BOOLEAN DEFAULT FALSE)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r public.return_requests%ROWTYPE;
  v_status TEXT;
  v_open INTEGER;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO r FROM public.return_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;

  IF p_action = 'approve' THEN
    IF r.status <> 'pending' OR r.kind <> 'return' THEN RAISE EXCEPTION 'This request cannot be approved'; END IF;
    v_status := 'approved';
    PERFORM public.apply_suborder_status(r.suborder_id, 'returned', p_notes, NULL);
  ELSIF p_action = 'reject' THEN
    IF r.status <> 'pending' OR r.kind <> 'return' THEN RAISE EXCEPTION 'This request cannot be rejected'; END IF;
    v_status := 'rejected';
  ELSIF p_action = 'refund' THEN
    IF NOT ((r.kind = 'return' AND r.status = 'approved') OR (r.kind = 'cancellation' AND r.status = 'pending')) THEN
      RAISE EXCEPTION 'This request is not ready to be refunded';
    END IF;
    IF char_length(trim(COALESCE(p_reference, ''))) < 3 THEN
      RAISE EXCEPTION 'Enter the refund transaction reference';
    END IF;
    v_status := 'refunded';
    IF r.kind = 'return' THEN
      PERFORM public.apply_suborder_status(r.suborder_id, 'refunded', p_notes, NULL);
      IF p_restock THEN PERFORM public.restock_suborder(r.order_id, r.suborder_id); END IF;
    END IF;
  ELSE
    RAISE EXCEPTION 'Unknown action';
  END IF;

  UPDATE public.return_requests SET
    status = v_status,
    admin_notes = COALESCE(NULLIF(left(p_notes, 1000), ''), admin_notes),
    refund_reference = CASE WHEN v_status = 'refunded' THEN left(trim(p_reference), 100) ELSE refund_reference END,
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE id = p_request_id;

  PERFORM public.sync_order_status(r.order_id);

  IF v_status = 'refunded' THEN
    SELECT count(*) INTO v_open FROM public.suborders
    WHERE order_id = r.order_id AND status NOT IN ('refunded','cancelled');
    UPDATE public.orders SET
      payment_status = CASE WHEN v_open = 0 THEN 'refunded' ELSE 'partially_refunded' END,
      updated_at = now()
    WHERE id = r.order_id;
    UPDATE public.payments SET
      status = CASE WHEN v_open = 0 THEN 'refunded' ELSE 'partially_refunded' END, updated_at = now()
    WHERE order_id = r.order_id AND status IN ('paid','partially_refunded');
  END IF;

  INSERT INTO public.order_events (order_id, suborder_id, event_type, new_status, actor_id, notes)
  VALUES (r.order_id, r.suborder_id, 'return_' || v_status, v_status, auth.uid(), left(p_notes, 500));
  IF r.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    VALUES (r.user_id, 'Return ' || v_status,
      CASE v_status
        WHEN 'approved' THEN 'Your return was approved. We will arrange collection.'
        WHEN 'rejected' THEN 'Your return was not approved. ' || COALESCE(p_notes, '')
        ELSE 'Your refund of Rs. ' || round(r.refund_amount) || ' has been sent.' END,
      'order', '/orders/' || r.order_id);
  END IF;
  RETURN jsonb_build_object('order_id', r.order_id, 'buyer_id', r.user_id, 'status', v_status);
END $$;
REVOKE ALL ON FUNCTION public.review_return(UUID, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_return(UUID, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;

-- 5.5 Payouts ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_payout(p_amount NUMERIC, p_method TEXT, p_notes TEXT DEFAULT NULL)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_vendor UUID := public.get_approved_vendor_id(auth.uid());
  v_balance NUMERIC;
  v_id UUID;
BEGIN
  IF v_vendor IS NULL THEN RAISE EXCEPTION 'You must be an approved vendor'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Amount must be positive'; END IF;
  SELECT balance INTO v_balance FROM public.seller_wallets WHERE vendor_id = v_vendor FOR UPDATE;
  IF v_balance IS NULL OR v_balance < p_amount THEN RAISE EXCEPTION 'Insufficient balance'; END IF;
  IF EXISTS (SELECT 1 FROM public.payouts WHERE vendor_id = v_vendor AND status IN ('pending','approved','processing')) THEN
    RAISE EXCEPTION 'You already have a payout request in progress';
  END IF;
  INSERT INTO public.payouts (vendor_id, amount, payment_method, notes)
  VALUES (v_vendor, p_amount, left(p_method, 50), left(p_notes, 500)) RETURNING id INTO v_id;
  PERFORM public.notify_admins('New payout request', 'A seller has requested a payout of Rs. ' || round(p_amount) || '.', 'payment', '/admin');
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.request_payout(NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_payout(NUMERIC, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.process_payout(p_payout_id UUID, p_status TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.payouts%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO p FROM public.payouts WHERE id = p_payout_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payout not found'; END IF;
  IF NOT (CASE p.status
       WHEN 'pending' THEN p_status IN ('approved','failed','cancelled')
       WHEN 'approved' THEN p_status IN ('completed','failed')
       WHEN 'processing' THEN p_status IN ('completed','failed')
       ELSE FALSE END) THEN
    RAISE EXCEPTION 'Cannot move payout from "%" to "%"', p.status, p_status;
  END IF;
  IF p_status = 'completed' THEN
    PERFORM public.debit_vendor_wallet(p.vendor_id, p.amount, NULL, NULL, 'Payout', 'payout',
      jsonb_build_object('payout_id', p.id)::text);
  END IF;
  UPDATE public.payouts SET status = p_status, processed_by = auth.uid(), processed_at = now(), updated_at = now()
  WHERE id = p_payout_id;
  INSERT INTO public.notifications (user_id, title, message, type, link)
  SELECT user_id,
    CASE p_status WHEN 'completed' THEN 'Payout sent' WHEN 'approved' THEN 'Payout approved' ELSE 'Payout not processed' END,
    'Your payout request of Rs. ' || round(p.amount) || ' is now ' || p_status || '.', 'payment', '/vendor'
  FROM public.vendors WHERE id = p.vendor_id;
END $$;
REVOKE ALL ON FUNCTION public.process_payout(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_payout(UUID, TEXT) TO authenticated;

-- 5.6 Payments -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_payment(
  p_order_id UUID, p_user_id UUID, p_provider TEXT, p_amount NUMERIC, p_idempotency_key TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders%ROWTYPE;
  v_id UUID;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND OR o.user_id IS DISTINCT FROM auth.uid() OR p_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF round(p_amount * 100) <> round(o.total_amount * 100) THEN
    RAISE EXCEPTION 'Payment amount does not match the order total';
  END IF;
  INSERT INTO public.payments (order_id, user_id, provider, amount, idempotency_key)
  VALUES (p_order_id, p_user_id, p_provider, o.total_amount, p_idempotency_key)
  ON CONFLICT (idempotency_key) DO UPDATE SET updated_at = now()
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.record_payment(UUID, UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_payment(UUID, UUID, TEXT, NUMERIC, TEXT) TO authenticated;

-- 5.7 Account deletion ----------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF public.is_admin() THEN RAISE EXCEPTION 'Administrator accounts cannot be deleted here'; END IF;
  IF EXISTS (SELECT 1 FROM public.vendors WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'This account has a seller store. Please contact support to close it first.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.orders WHERE user_id = v_uid
             AND status NOT IN ('delivered','completed','cancelled','refunded')) THEN
    RAISE EXCEPTION 'You have orders in progress. You can delete your account once they are completed.';
  END IF;
  -- Orders stay for accounting, with the personal details removed.
  UPDATE public.orders SET shipping_address = '{"deleted": true}'::jsonb, notes = NULL WHERE user_id = v_uid;
  UPDATE public.return_requests SET details = NULL WHERE user_id = v_uid;
  DELETE FROM public.newsletter_subscribers
  WHERE email = (SELECT lower(email) FROM auth.users WHERE id = v_uid);
  DELETE FROM auth.users WHERE id = v_uid;
END $$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

-- 5.8 Newsletter -----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.subscribe_newsletter(p_email TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
BEGIN
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN
    RAISE EXCEPTION 'Please enter a valid email address';
  END IF;
  INSERT INTO public.newsletter_subscribers (email) VALUES (v_email) ON CONFLICT (email) DO NOTHING;
END $$;
GRANT EXECUTE ON FUNCTION public.subscribe_newsletter(TEXT) TO anon, authenticated;

-- 5.9 Low stock alerts ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_low_stock()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.vendor_id IS NOT NULL
     AND OLD.stock_quantity > NEW.low_stock_threshold
     AND NEW.stock_quantity <= NEW.low_stock_threshold THEN
    INSERT INTO public.notifications (user_id, title, message, type, link)
    SELECT user_id, 'Low stock', format('"%s" has %s left.', NEW.name, NEW.stock_quantity), 'product', '/vendor'
    FROM public.vendors WHERE id = NEW.vendor_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_notify_low_stock ON public.products;
CREATE TRIGGER trg_notify_low_stock AFTER UPDATE OF stock_quantity ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.notify_low_stock();

-- 5.10 First-run setup -----------------------------------------------------------
-- A signed-in visitor can't see other profiles, so the setup page needs this to
-- know whether an administrator already exists.
CREATE OR REPLACE FUNCTION public.admin_exists()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin')
$$;
REVOKE ALL ON FUNCTION public.admin_exists() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_exists() TO authenticated;

-- 5.11 Home page numbers ------------------------------------------------------
-- Counted live, never typed in. Orders and profiles are private, so visitors
-- get totals only. The heading and visibility come from the admin's content row.
CREATE OR REPLACE FUNCTION public.marketplace_stats()
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'visible', COALESCE((SELECT is_active FROM public.homepage_content WHERE section_type = 'stats'), TRUE),
    'title', (SELECT title FROM public.homepage_content WHERE section_type = 'stats'),
    'description', (SELECT description FROM public.homepage_content WHERE section_type = 'stats'),
    'products', (
      SELECT count(*) FROM public.products p LEFT JOIN public.vendors v ON v.id = p.vendor_id
      WHERE p.is_active AND NOT p.is_deleted AND p.approval_status = 'approved'
        AND p.product_status = 'published' AND (p.vendor_id IS NULL OR v.status = 'approved')),
    'vendors', (SELECT count(*) FROM public.vendors WHERE status = 'approved' AND NOT is_deleted),
    'customers', (SELECT count(DISTINCT user_id) FROM public.orders WHERE status IN ('delivered', 'completed')),
    'reviews', (SELECT count(*) FROM public.reviews WHERE NOT is_hidden),
    'positive_reviews', (SELECT count(*) FROM public.reviews WHERE NOT is_hidden AND rating >= 4)
  )
$$;
REVOKE ALL ON FUNCTION public.marketplace_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.marketplace_stats() TO anon, authenticated;

-- 5.12 Remove invented figures the setup script seeded -------------------------
-- Only text that is still exactly as seeded is changed; admin edits are kept.
UPDATE public.homepage_content SET metadata = metadata - 'statistics'
WHERE section_type = 'stats' AND metadata ? 'statistics';
UPDATE public.homepage_content SET title = 'The marketplace today'
WHERE section_type = 'stats' AND title = 'Trusted by Thousands';
UPDATE public.homepage_content SET subtitle = NULL
WHERE section_type = 'hero' AND subtitle = 'Trusted by 10,000+ customers across Nepal';
UPDATE public.homepage_content SET badge_text = NULL
WHERE section_type = 'hero' AND badge_text = 'Trusted by 10,000+ customers across Nepal';
UPDATE public.homepage_content SET metadata = metadata - 'stats'
WHERE section_type = 'hero' AND metadata #>> '{stats,value}' = '500+';
UPDATE public.homepage_content
SET metadata = replace(metadata::text, '"Free Delivery over Rs. 2000"', '"Free Delivery over Rs. 5,000"')::jsonb
WHERE section_type = 'cta';

-- Internal building blocks: never callable from the API.
REVOKE ALL ON FUNCTION public.settle_suborder(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reverse_suborder(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.restock_suborder(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.suborder_refund_amount(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_order_status(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_suborder_status(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_order_cancellation(UUID, TEXT) FROM PUBLIC, anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
