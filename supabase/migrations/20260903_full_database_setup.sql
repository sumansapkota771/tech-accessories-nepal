-- ============================================================================
-- TECH ACCESSORIES NEPAL — FULL DATABASE SETUP (UNIFIED)
-- ============================================================================
-- One file containing the complete Postgres schema for the project.
--
-- This consolidates every migration ever applied:
--
--   Legacy scripts (recovered from git history, previously under scripts/):
--     • 000_fresh_install.sql      → core commerce schema + RLS + triggers +
--                                    sample data (this file is itself the
--                                    authoritative consolidation of the older
--                                    incremental scripts/001–010; those ten
--                                    files are intentionally NOT replayed)
--     • 000b_extra_dummy_products.sql
--     • 000c_dummy_vendors.sql
--     • 000d_storage_setup.sql
--     • 000e_reviews.sql
--     • 000f_wishlist.sql
--     • 000g_order_tracking.sql
--
--   Current supabase/migrations (blog + homepage content):
--     • 20260819_blog_cms.sql
--     • 20260828_homepage_content.sql
--     • 20260828_expanded_site_content.sql
--     • 20260830_offers_section.sql
--     • 20260901_homepage_section_types.sql
--     • 20260902_ads_section.sql
--
-- The file is idempotent: CREATE TABLE IF NOT EXISTS, DROP POLICY IF EXISTS /
-- CREATE POLICY, ON CONFLICT, and WHERE NOT EXISTS guards make it safe to run
-- on a fresh database or on one that already has some migrations applied.
--
-- Suggested order matters (commerce → extensions → blog → homepage content).
-- ============================================================================

-- ============================================================================
-- PART 1 — CORE COMMERCE SCHEMA
-- (consolidated from scripts/000_fresh_install.sql, which supersedes 001–010)
-- ============================================================================

-- ------------------------------------------------------------
-- 1.1 profiles + auto-create on signup
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  address TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'vendor', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------
-- 1.2 categories
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  meta_title TEXT,
  meta_description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ------------------------------------------------------------
-- 1.3 vendors
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  store_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  banner_url TEXT,
  phone TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'suspended', 'blocked', 'expired')),
  commission_rate NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  full_name TEXT,
  location TEXT,
  pan_number TEXT,
  pan_file_url TEXT,
  vat_number TEXT,
  vat_file_url TEXT,
  business_registration_number TEXT,
  self_delivery_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  self_delivery_confirmed_at TIMESTAMP WITH TIME ZONE,
  delivery_areas TEXT[],
  delivery_charge DECIMAL(10,2) DEFAULT 0,
  estimated_delivery_time TEXT,
  free_delivery_threshold DECIMAL(10,2) DEFAULT 0,
  rejection_reason TEXT,
  rejected_at TIMESTAMP WITH TIME ZONE,
  under_review_at TIMESTAMP WITH TIME ZONE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  avg_rating NUMERIC(3,2) NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  fulfillment_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  cancellation_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  reputation_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  last_reputation_update TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendors_status ON public.vendors(status);

-- ------------------------------------------------------------
-- 1.4 products
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  image_url TEXT,
  images TEXT[],
  stock_quantity INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  specifications JSONB,
  brand TEXT,
  sku TEXT,
  condition TEXT NOT NULL DEFAULT 'new' CHECK (condition IN ('new', 'refurbished', 'used')),
  warranty TEXT,
  video_url TEXT,
  delivery_info TEXT,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  variants JSONB,
  product_status TEXT NOT NULL DEFAULT 'published'
    CHECK (product_status IN ('draft', 'pending', 'qc_changes_requested', 'qc_rejected',
                              'approved', 'published', 'unpublished', 'suspended', 'deleted')),
  qc_notes TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_vendor_id   ON public.products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);

-- ------------------------------------------------------------
-- 1.5 cart_items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- ------------------------------------------------------------
-- 1.6 orders (dual FK so PostgREST can embed profiles + auth.users)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'partially_shipped', 'shipped', 'partially_delivered', 'delivered', 'completed', 'cancelled')),
  shipping_address JSONB NOT NULL,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  delivery_method TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT orders_user_id_auth_users_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT orders_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------
-- 1.7 suborders (per-vendor slice of an order)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suborders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'processing', 'ready_for_delivery', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  commission_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  commission_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  delivery_charge DECIMAL(10,2) NOT NULL DEFAULT 0,
  estimated_delivery_time TEXT,
  delivery_area TEXT,
  tracking_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_suborders_order_id  ON public.suborders(order_id);
CREATE INDEX IF NOT EXISTS idx_suborders_vendor_id ON public.suborders(vendor_id);

-- ------------------------------------------------------------
-- 1.8 order_items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  suborder_id UUID REFERENCES public.suborders(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_vendor_id   ON public.order_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_order_items_suborder_id ON public.order_items(suborder_id);

-- ------------------------------------------------------------
-- 1.9 Helper functions (SECURITY DEFINER so RLS can't recurse into itself)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_admin_role(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM public.profiles WHERE id = user_uuid;
  RETURN COALESCE(user_role = 'admin', false);
EXCEPTION
  WHEN OTHERS THEN
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_vendor_id(user_uuid UUID)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  SELECT id INTO v_id FROM public.vendors WHERE user_id = user_uuid;
  RETURN v_id;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_approved_vendor_id(user_uuid UUID)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  SELECT id INTO v_id FROM public.vendors WHERE user_id = user_uuid AND status = 'approved';
  RETURN v_id;
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.check_admin_role(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_vendor_id(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_approved_vendor_id(UUID) TO authenticated, anon;

-- ------------------------------------------------------------
-- 1.10 Protective triggers
-- ------------------------------------------------------------
-- Only an admin may grant 'admin'; the one exception is bootstrapping the
-- very first admin account when none exists yet (app/admin/setup).
CREATE OR REPLACE FUNCTION public.protect_profile_role_field()
RETURNS TRIGGER AS $$
BEGIN
  IF public.check_admin_role(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF NEW.role = 'admin' AND EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.role := OLD.role;
    ELSE
      NEW.role := 'user';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_profile_role_field ON public.profiles;
CREATE TRIGGER trg_protect_profile_role_field
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role_field();

-- Only an admin may change a vendor's status/commission_rate.
CREATE OR REPLACE FUNCTION public.protect_vendor_admin_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.check_admin_role(auth.uid()) THEN
    NEW.status := OLD.status;
    NEW.commission_rate := OLD.commission_rate;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_vendor_admin_fields ON public.vendors;
CREATE TRIGGER trg_protect_vendor_admin_fields
  BEFORE UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_admin_fields();

-- New vendor-owned products always start 'pending'; vendors can't self-approve.
CREATE OR REPLACE FUNCTION public.protect_product_approval_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.vendor_id IS NOT NULL AND NOT public.check_admin_role(auth.uid()) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.approval_status := 'pending';
    ELSIF NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
      NEW.approval_status := OLD.approval_status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_product_approval_status ON public.products;
CREATE TRIGGER trg_protect_product_approval_status
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.protect_product_approval_status();

-- Customers may only self-cancel a pending order; everything else needs admin.
CREATE OR REPLACE FUNCTION public.protect_order_customer_updates()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.check_admin_role(auth.uid()) THEN
    IF OLD.status = 'pending' AND NEW.status = 'cancelled' THEN
      NULL;
    ELSE
      NEW.status := OLD.status;
    END IF;
    NEW.total_amount := OLD.total_amount;
    NEW.payment_status := OLD.payment_status;
    NEW.payment_method := OLD.payment_method;
    NEW.user_id := OLD.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_order_customer_updates ON public.orders;
CREATE TRIGGER trg_protect_order_customer_updates
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.protect_order_customer_updates();

-- Only status is vendor-editable on a suborder; financial fields are fixed.
CREATE OR REPLACE FUNCTION public.protect_suborder_financial_fields()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.check_admin_role(auth.uid()) THEN
    NEW.order_id := OLD.order_id;
    NEW.vendor_id := OLD.vendor_id;
    NEW.subtotal := OLD.subtotal;
    NEW.commission_rate := OLD.commission_rate;
    NEW.commission_amount := OLD.commission_amount;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_suborder_financial_fields ON public.suborders;
CREATE TRIGGER trg_protect_suborder_financial_fields
  BEFORE UPDATE ON public.suborders
  FOR EACH ROW EXECUTE FUNCTION public.protect_suborder_financial_fields();

-- ------------------------------------------------------------
-- 1.11 Enable row-level security
-- ------------------------------------------------------------
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suborders    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items  ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- 1.12 RLS policies
-- ------------------------------------------------------------
-- profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.check_admin_role(auth.uid()))
  WITH CHECK (id = auth.uid() OR public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own" ON public.profiles
  FOR DELETE TO authenticated
  USING (id = auth.uid());

-- categories: public read, admin write
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.categories;
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

-- vendors
DROP POLICY IF EXISTS "vendors_public_read_approved" ON public.vendors;
CREATE POLICY "vendors_public_read_approved" ON public.vendors
  FOR SELECT TO anon, authenticated
  USING (status = 'approved');

DROP POLICY IF EXISTS "vendors_select_own" ON public.vendors;
CREATE POLICY "vendors_select_own" ON public.vendors
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "vendors_insert_own_application" ON public.vendors;
CREATE POLICY "vendors_insert_own_application" ON public.vendors
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "vendors_update_own_or_admin" ON public.vendors;
CREATE POLICY "vendors_update_own_or_admin" ON public.vendors
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.check_admin_role(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "vendors_admin_all" ON public.vendors;
CREATE POLICY "vendors_admin_all" ON public.vendors
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

-- products
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    AND approval_status = 'approved'
    AND (vendor_id IS NULL OR vendor_id IN (SELECT id FROM public.vendors WHERE status = 'approved'))
  );

DROP POLICY IF EXISTS "products_admin_all" ON public.products;
CREATE POLICY "products_admin_all" ON public.products
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "products_vendor_manage_own" ON public.products;
CREATE POLICY "products_vendor_manage_own" ON public.products
  FOR ALL TO authenticated
  USING (vendor_id = public.get_approved_vendor_id(auth.uid()))
  WITH CHECK (vendor_id = public.get_approved_vendor_id(auth.uid()));

-- cart_items: fully self-owned
DROP POLICY IF EXISTS "cart_items_own_access" ON public.cart_items;
CREATE POLICY "cart_items_own_access" ON public.cart_items
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- orders
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "orders_update_own_or_admin" ON public.orders;
CREATE POLICY "orders_update_own_or_admin" ON public.orders
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.check_admin_role(auth.uid()))
  WITH CHECK (user_id = auth.uid() OR public.check_admin_role(auth.uid()));

-- suborders
DROP POLICY IF EXISTS "suborders_vendor_select_own" ON public.suborders;
CREATE POLICY "suborders_vendor_select_own" ON public.suborders
  FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));

DROP POLICY IF EXISTS "suborders_vendor_update_own" ON public.suborders;
CREATE POLICY "suborders_vendor_update_own" ON public.suborders
  FOR UPDATE TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()))
  WITH CHECK (vendor_id = public.get_vendor_id(auth.uid()));

DROP POLICY IF EXISTS "suborders_customer_select" ON public.suborders;
CREATE POLICY "suborders_customer_select" ON public.suborders
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = suborders.order_id AND orders.user_id = auth.uid()));

DROP POLICY IF EXISTS "suborders_insert_own_order" ON public.suborders;
CREATE POLICY "suborders_insert_own_order" ON public.suborders
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_id AND orders.user_id = auth.uid()));

DROP POLICY IF EXISTS "suborders_admin_all" ON public.suborders;
CREATE POLICY "suborders_admin_all" ON public.suborders
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

-- order_items
DROP POLICY IF EXISTS "order_items_select_own_or_vendor_or_admin" ON public.order_items;
CREATE POLICY "order_items_select_own_or_vendor_or_admin" ON public.order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
    OR vendor_id = public.get_vendor_id(auth.uid())
    OR public.check_admin_role(auth.uid())
  );

DROP POLICY IF EXISTS "order_items_insert_own_order" ON public.order_items;
CREATE POLICY "order_items_insert_own_order" ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_id AND orders.user_id = auth.uid()));

-- ------------------------------------------------------------
-- 1.13 Sample seed data (safe to delete later from the admin panel)
-- ------------------------------------------------------------
INSERT INTO public.categories (name, description, image_url) VALUES
('Phone Cases', 'Protective cases for smartphones', '/placeholder.svg?height=200&width=200'),
('Chargers & Cables', 'Charging solutions and cables', '/placeholder.svg?height=200&width=200'),
('Headphones & Earbuds', 'Audio accessories and headphones', '/placeholder.svg?height=200&width=200'),
('Screen Protectors', 'Screen protection for devices', '/placeholder.svg?height=200&width=200'),
('Power Banks', 'Portable charging solutions', '/placeholder.svg?height=200&width=200'),
('Phone Stands & Mounts', 'Device holders and mounts', '/placeholder.svg?height=200&width=200')
ON CONFLICT (name) DO NOTHING;

WITH category_ids AS (
  SELECT id, name FROM public.categories
),
new_products (product_name, product_description, product_price, original_price, category_name, main_image, product_images, stock, is_featured, specs) AS (
  VALUES
    ('iPhone 15 Pro Clear Case', 'Premium transparent case with MagSafe compatibility', 2500.00, 3000.00, 'Phone Cases', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 50, true, '{"material": "TPU", "compatibility": "iPhone 15 Pro", "features": ["MagSafe", "Drop Protection"]}'::jsonb),
    ('Samsung Galaxy S24 Leather Case', 'Genuine leather case with card slots', 3200.00, 3800.00, 'Phone Cases', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 30, true, '{"material": "Genuine Leather", "compatibility": "Samsung Galaxy S24", "features": ["Card Slots", "Premium Feel"]}'::jsonb),
    ('USB-C Fast Charger 65W', 'High-speed charging adapter with USB-C', 1800.00, 2200.00, 'Chargers & Cables', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 75, true, '{"power": "65W", "ports": "USB-C", "features": ["Fast Charging", "Compact Design"]}'::jsonb),
    ('Lightning to USB-C Cable 2m', 'Durable braided cable for Apple devices', 1200.00, 1500.00, 'Chargers & Cables', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 100, false, '{"length": "2m", "material": "Braided Nylon", "compatibility": "iPhone, iPad"}'::jsonb),
    ('Wireless Bluetooth Earbuds Pro', 'Premium earbuds with noise cancellation', 8500.00, 10000.00, 'Headphones & Earbuds', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 25, true, '{"battery": "8 hours + 24h case", "features": ["ANC", "Wireless Charging", "IPX4"]}'::jsonb),
    ('Gaming Headset RGB', 'Professional gaming headset with RGB lighting', 6500.00, 7500.00, 'Headphones & Earbuds', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 40, false, '{"connectivity": "USB + 3.5mm", "features": ["RGB Lighting", "Surround Sound"]}'::jsonb),
    ('Tempered Glass Screen Protector', '9H hardness screen protection', 800.00, 1000.00, 'Screen Protectors', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 200, false, '{"hardness": "9H", "thickness": "0.33mm", "features": ["Anti-Fingerprint"]}'::jsonb),
    ('20000mAh Power Bank', 'High-capacity portable charger with fast charging', 4500.00, 5200.00, 'Power Banks', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 60, true, '{"capacity": "20000mAh", "ports": "2x USB-A, 1x USB-C", "features": ["Fast Charging", "LED Display"]}'::jsonb),
    ('Adjustable Phone Stand', 'Foldable desktop stand for phones and tablets', 1500.00, 1800.00, 'Phone Stands & Mounts', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 80, false, '{"material": "Aluminum Alloy", "compatibility": "4-12 inch devices", "features": ["Adjustable Angle", "Foldable"]}'::jsonb),
    ('Car Phone Mount Magnetic', 'Strong magnetic car mount for dashboard', 2200.00, 2600.00, 'Phone Stands & Mounts', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 45, false, '{"mount_type": "Dashboard/Windshield", "features": ["360 Rotation", "Strong Magnets"]}'::jsonb)
)
INSERT INTO public.products (name, description, price, original_price, category_id, image_url, images, stock_quantity, is_featured, specifications)
SELECT np.product_name, np.product_description, np.product_price, np.original_price, cat.id,
       np.main_image, np.product_images, np.stock, np.is_featured, np.specs
FROM new_products np
JOIN category_ids cat ON cat.name = np.category_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE p.name = np.product_name
);

-- ============================================================================
-- PART 2 — STORAGE SETUP
-- (consolidated from scripts/000d_storage_setup.sql)
-- ============================================================================
-- Path convention: every upload lives under "<uploader's auth uid>/...",
-- e.g. "3fa8.../products/172-abc123.jpg" (checked via storage.foldername).

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'images',
  'images',
  true,
  5242880, -- 5MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "images_public_read" ON storage.objects;
CREATE POLICY "images_public_read" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'images');

DROP POLICY IF EXISTS "images_owner_insert" ON storage.objects;
CREATE POLICY "images_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "images_owner_update" ON storage.objects;
CREATE POLICY "images_owner_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "images_owner_delete" ON storage.objects;
CREATE POLICY "images_owner_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "images_admin_all" ON storage.objects;
CREATE POLICY "images_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'images' AND public.check_admin_role(auth.uid()))
  WITH CHECK (bucket_id = 'images' AND public.check_admin_role(auth.uid()));

-- ============================================================================
-- PART 3 — REVIEWS
-- (consolidated from scripts/000e_reviews.sql)
-- ============================================================================
-- A review requires a verified purchase: the reviewer must own a delivered
-- order_item for that product.

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews(product_id);

ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_user_id_profiles_fkey;
ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reviews_insert_verified_purchase" ON public.reviews;
CREATE POLICY "reviews_insert_verified_purchase" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      LEFT JOIN public.suborders so ON so.id = oi.suborder_id
      WHERE oi.product_id = reviews.product_id
        AND o.user_id = auth.uid()
        AND (so.status = 'delivered' OR (so.id IS NULL AND o.status = 'delivered'))
    )
  );

DROP POLICY IF EXISTS "reviews_update_own" ON public.reviews;
CREATE POLICY "reviews_update_own" ON public.reviews
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "reviews_delete_own_or_admin" ON public.reviews;
CREATE POLICY "reviews_delete_own_or_admin" ON public.reviews
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.check_admin_role(auth.uid()));

-- ============================================================================
-- PART 4 — WISHLISTS
-- (consolidated from scripts/000f_wishlist.sql)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON public.wishlists(user_id);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlists_own_access" ON public.wishlists;
CREATE POLICY "wishlists_own_access" ON public.wishlists
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- PART 5 — ORDER TRACKING
-- (consolidated from scripts/000g_order_tracking.sql)
-- ============================================================================

ALTER TABLE public.suborders ADD COLUMN IF NOT EXISTS tracking_number TEXT;

-- ============================================================================
-- PART 6 — OPTIONAL DEMO DATA: EXTRA PRODUCTS + CATEGORIES
-- (consolidated from scripts/000b_extra_dummy_products.sql)
-- Safe to run multiple times. SKIP THIS SECTION in production.
-- ============================================================================

INSERT INTO public.categories (name, description, image_url) VALUES
('Keyboards & Mice', 'Wired and wireless input devices', '/placeholder.svg?height=200&width=200'),
('Laptop Bags & Sleeves', 'Carrying cases and protection for laptops', '/placeholder.svg?height=200&width=200'),
('Smartwatch Accessories', 'Bands, chargers, and cases for smartwatches', '/placeholder.svg?height=200&width=200')
ON CONFLICT (name) DO NOTHING;

WITH category_ids AS (
  SELECT id, name FROM public.categories
),
new_products (product_name, product_description, product_price, original_price, category_name, main_image, product_images, stock, is_featured, specs) AS (
  VALUES
    ('Wireless Mechanical Keyboard', 'Compact 75% layout with hot-swappable switches', 7500.00, 8500.00, 'Keyboards & Mice', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 20, true, '{"switches": "Hot-swappable", "connectivity": "Bluetooth + 2.4GHz", "battery": "4000mAh"}'::jsonb),
    ('Ergonomic Wireless Mouse', 'Vertical design to reduce wrist strain', 2800.00, 3300.00, 'Keyboards & Mice', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 40, false, '{"dpi": "4000", "connectivity": "2.4GHz", "battery_life": "3 months"}'::jsonb),
    ('Silent Click Mouse', 'Noiseless buttons for office use', 1500.00, 1800.00, 'Keyboards & Mice', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 65, false, '{"dpi": "1600", "connectivity": "USB Receiver"}'::jsonb),
    ('15.6" Laptop Sleeve', 'Water-resistant neoprene sleeve', 1400.00, 1700.00, 'Laptop Bags & Sleeves', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 55, true, '{"size": "15.6 inch", "material": "Neoprene", "water_resistant": "Yes"}'::jsonb),
    ('Anti-Theft Laptop Backpack', 'Backpack with USB charging port and hidden zippers', 3800.00, 4500.00, 'Laptop Bags & Sleeves', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 35, true, '{"capacity": "25L", "features": ["USB Charging Port", "Anti-Theft Zippers"]}'::jsonb),
    ('Smartwatch Silicone Band', 'Adjustable replacement band, multiple colors', 900.00, 1100.00, 'Smartwatch Accessories', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 90, false, '{"material": "Silicone", "compatibility": "22mm lugs"}'::jsonb),
    ('Smartwatch Magnetic Charger', 'Portable USB-C magnetic charging puck', 1600.00, 1900.00, 'Smartwatch Accessories', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 50, false, '{"connector": "USB-C", "cable_length": "1m"}'::jsonb),
    ('7-in-1 USB-C Hub', 'HDMI, USB-A, SD card reader, and PD passthrough', 3200.00, 3800.00, 'Chargers & Cables', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 45, true, '{"ports": "HDMI, 3x USB-A, SD, microSD, PD", "compatibility": "USB-C laptops"}'::jsonb),
    ('True Wireless Earbuds', 'Compact earbuds with charging case', 4200.00, 5000.00, 'Headphones & Earbuds', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 60, false, '{"battery": "6 hours + 24h case", "connectivity": "Bluetooth 5.2"}'::jsonb),
    ('10000mAh Slim Power Bank', 'Pocket-sized fast-charging power bank', 2600.00, 3000.00, 'Power Banks', '/placeholder.svg?height=400&width=400', ARRAY['/placeholder.svg?height=400&width=400'], 70, false, '{"capacity": "10000mAh", "ports": "USB-A, USB-C", "features": ["Fast Charging"]}'::jsonb)
)
INSERT INTO public.products (name, description, price, original_price, category_id, image_url, images, stock_quantity, is_featured, specifications)
SELECT np.product_name, np.product_description, np.product_price, np.original_price, cat.id,
       np.main_image, np.product_images, np.stock, np.is_featured, np.specs
FROM new_products np
JOIN category_ids cat ON cat.name = np.category_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE p.name = np.product_name
);

-- ============================================================================
-- PART 7 — OPTIONAL DEMO DATA: DUMMY VENDORS
-- (consolidated from scripts/000c_dummy_vendors.sql)
-- Prerequisite: sign up these accounts first via /auth/sign-up, edit the
-- emails below to match real accounts, then run. SKIP in production.
-- ============================================================================

INSERT INTO public.vendors (user_id, store_name, slug, description, phone, address, status, commission_rate)
SELECT id, 'Kathmandu Gadgets', 'kathmandu-gadgets',
       'Your trusted source for phone and computer accessories in Kathmandu.',
       '+977-9800000001', 'New Road, Kathmandu', 'approved', 10
FROM auth.users WHERE email = 'vendor1@example.com'
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.profiles SET role = 'vendor' WHERE email = 'vendor1@example.com';

INSERT INTO public.vendors (user_id, store_name, slug, description, phone, address, status, commission_rate)
SELECT id, 'Pokhara Tech Hub', 'pokhara-tech-hub',
       'Audio gear, chargers, and computer peripherals shipped from Pokhara.',
       '+977-9800000002', 'Lakeside, Pokhara', 'approved', 12
FROM auth.users WHERE email = 'vendor2@example.com'
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.profiles SET role = 'vendor' WHERE email = 'vendor2@example.com';

-- Hand a few platform-owned dummy products to these stores.
UPDATE public.products
SET vendor_id = (SELECT id FROM public.vendors WHERE slug = 'kathmandu-gadgets')
WHERE name IN ('iPhone 15 Pro Clear Case', 'USB-C Fast Charger 65W', 'Wireless Bluetooth Earbuds Pro', 'Tempered Glass Screen Protector')
  AND vendor_id IS NULL
  AND EXISTS (SELECT 1 FROM public.vendors WHERE slug = 'kathmandu-gadgets');

UPDATE public.products
SET vendor_id = (SELECT id FROM public.vendors WHERE slug = 'pokhara-tech-hub')
WHERE name IN ('Samsung Galaxy S24 Leather Case', 'Gaming Headset RGB', '20000mAh Power Bank', 'Car Phone Mount Magnetic')
  AND vendor_id IS NULL
  AND EXISTS (SELECT 1 FROM public.vendors WHERE slug = 'pokhara-tech-hub');

-- ============================================================================
-- PART 8 — BLOG CMS
-- (consolidated from supabase/migrations/20260819_blog_cms.sql)
-- ============================================================================

-- 8.1 Generic updated_at trigger function used by the blog tables.
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 8.2 blog_authors — Author profiles
CREATE TABLE IF NOT EXISTS public.blog_authors (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  bio        TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

DROP TRIGGER IF EXISTS set_blog_authors_updated_at ON public.blog_authors;
CREATE TRIGGER set_blog_authors_updated_at
  BEFORE UPDATE ON public.blog_authors
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_blog_authors_slug ON public.blog_authors (slug);

-- 8.3 blog_categories — Taxonomy for blog posts
CREATE TABLE IF NOT EXISTS public.blog_categories (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  description      TEXT,
  meta_title       TEXT,
  meta_description TEXT,
  sort_order       INTEGER DEFAULT 0,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

DROP TRIGGER IF EXISTS set_blog_categories_updated_at ON public.blog_categories;
CREATE TRIGGER set_blog_categories_updated_at
  BEFORE UPDATE ON public.blog_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_blog_categories_slug ON public.blog_categories (slug);

-- 8.4 blog_posts — Articles / posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  content          JSONB DEFAULT '[]'::jsonb,
  excerpt          TEXT,
  cover_image      TEXT,
  cover_alt        TEXT,
  author_id        UUID REFERENCES public.blog_authors(id) ON DELETE SET NULL,
  status           TEXT DEFAULT 'draft'
                   CHECK (status IN ('draft','in_review','scheduled','published','archived')),
  published_at     TIMESTAMPTZ,
  scheduled_at     TIMESTAMPTZ,
  meta_title       TEXT,
  meta_description TEXT,
  focus_keyword    TEXT,
  reading_time     INTEGER DEFAULT 0,
  view_count       INTEGER DEFAULT 0,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

DROP TRIGGER IF EXISTS set_blog_posts_updated_at ON public.blog_posts;
CREATE TRIGGER set_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_blog_posts_slug         ON public.blog_posts (slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status       ON public.blog_posts (status);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON public.blog_posts (published_at);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author_id    ON public.blog_posts (author_id);

-- 8.5 blog_post_categories — Many-to-many join table
CREATE TABLE IF NOT EXISTS public.blog_post_categories (
  post_id     UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.blog_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, category_id)
);

-- ============================================================================
-- PART 9 — HOMEPAGE CONTENT
-- (consolidated from 20260828_homepage_content.sql,
--  20260828_expanded_site_content.sql, 20260830_offers_section.sql,
--  20260901_homepage_section_types.sql, 20260902_ads_section.sql)
-- ============================================================================

-- 9.1 updated_at trigger function for homepage_content.
CREATE OR REPLACE FUNCTION public.update_homepage_content_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 9.2 Core table (hero, stats, cta, features, offers, standards, commitments,
--     ads, privacy, terms, returns).
CREATE TABLE IF NOT EXISTS public.homepage_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  section_type TEXT NOT NULL CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'ads', 'privacy', 'terms', 'returns'
  )),
  title TEXT,
  subtitle TEXT,
  description TEXT,
  primary_image_url TEXT,
  secondary_image_url TEXT,
  badge_text TEXT,
  cta_primary_text TEXT,
  cta_primary_url TEXT,
  cta_secondary_text TEXT,
  cta_secondary_url TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  UNIQUE(section_type)
);

-- 9.3 Widen the CHECK constraint to the full set (handles pre-existing tables).
ALTER TABLE homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'ads', 'privacy', 'terms', 'returns'
  ));

-- 9.4 Indexes
CREATE INDEX IF NOT EXISTS idx_homepage_content_section ON homepage_content(section_type);
CREATE INDEX IF NOT EXISTS idx_homepage_content_active  ON homepage_content(is_active);
CREATE INDEX IF NOT EXISTS idx_homepage_content_order    ON homepage_content(display_order);

-- 9.5 updated_at trigger
DROP TRIGGER IF EXISTS homepage_content_updated_at ON homepage_content;
CREATE TRIGGER homepage_content_updated_at
  BEFORE UPDATE ON homepage_content
  FOR EACH ROW
  EXECUTE FUNCTION public.update_homepage_content_updated_at();

-- ------------------------------------------------------------
-- 9.6 Seed: default hero section
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, primary_image_url, badge_text,
  cta_primary_text, cta_primary_url, cta_secondary_text, cta_secondary_url,
  metadata, is_active
) VALUES (
  'hero',
  'Premium Tech. Zero Hassle.',
  'Trusted by 10,000+ customers across Nepal',
  'From fast chargers to studio-quality audio — all verified, all authentic, delivered to your door across Nepal.',
  'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800&h=800&fit=crop',
  'Trusted by 10,000+ customers across Nepal',
  'Shop All Products',
  '/products',
  'Browse Categories',
  '/categories',
  jsonb_build_object(
    'trust_indicators', jsonb_build_array(
      jsonb_build_object('icon', 'shield', 'text', 'Authentic Products'),
      jsonb_build_object('icon', 'zap', 'text', 'Fast Delivery'),
      jsonb_build_object('icon', 'credit-card', 'text', 'Cash on Delivery')
    ),
    'floating_badges', jsonb_build_array(
      jsonb_build_object('emoji', '⚡', 'title', 'Fast Charging', 'subtitle', '65W GaN'),
      jsonb_build_object('emoji', '🎧', 'title', 'Premium Audio', 'subtitle', 'ANC Earbuds')
    ),
    'stats', jsonb_build_object('value', '500+', 'label', 'Products Available')
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.7 Seed: default stats section
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, metadata, is_active
) VALUES (
  'stats',
  'Trusted by Thousands',
  null,
  'Building Nepal''s most trusted tech accessories marketplace',
  jsonb_build_object(
    'statistics', jsonb_build_array(
      jsonb_build_object('icon', 'package', 'value', 500, 'suffix', '+', 'label', 'Products', 'color', 'var(--signal)'),
      jsonb_build_object('icon', 'users', 'value', 10000, 'suffix', '+', 'label', 'Happy Customers', 'color', 'var(--brand-green)'),
      jsonb_build_object('icon', 'award', 'value', 98, 'suffix', '%', 'label', 'Satisfaction Rate', 'color', 'var(--signal)'),
      jsonb_build_object('icon', 'trending-up', 'value', 50, 'suffix', '+', 'label', 'Verified Vendors', 'color', 'var(--brand-green)')
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.8 Seed: Commitments (Why Choose Us) content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, badge_text, metadata, is_active
) VALUES (
  'commitments',
  'Engineered for trust across Nepal.',
  'Our Commitments',
  'We hold ourselves to rigorous standards from sourcing to doorstep fulfillment.',
  'Our Commitments',
  jsonb_build_object(
    'items', jsonb_build_array(
      jsonb_build_object(
        'label', '100% Certified Authentic',
        'detail', 'Direct from official distributors with full manufacturer warranty and serial verification. No parallel imports.'
      ),
      jsonb_build_object(
        'label', 'Same-Day Kathmandu Dispatch',
        'detail', 'Nationwide 2–4 day express tracked shipping. Cash on delivery available in all 77 districts.'
      ),
      jsonb_build_object(
        'label', '7-Day Return Window',
        'detail', 'Hassle-free inspection window with instant exchange or prompt refund on eligible orders.'
      ),
      jsonb_build_object(
        'label', 'Real Tech Experts',
        'detail', 'Our team in Kathmandu verifies compatibility and answers product questions before you commit.'
      ),
      jsonb_build_object(
        'label', 'Transparent Pricing',
        'detail', 'Direct import and distributor agreements. No inflated markups — just the genuine market price.'
      ),
      jsonb_build_object(
        'label', 'eSewa, Khalti & COD',
        'detail', 'Instant eSewa, Khalti, bank transfer, or secure cash on delivery. Pay how Nepal pays.'
      )
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.9 Seed: Standards & Quality Feature content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, primary_image_url, badge_text,
  cta_primary_text, cta_primary_url, metadata, is_active
) VALUES (
  'standards',
  'Quality You Can Rely On',
  'Why Choose Us',
  'We partner with authorized distributors to bring you authentic tech accessories at the best prices. Every product is verified, tested, and backed by warranty.',
  'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=800&h=1000&fit=crop',
  'Why Choose Us',
  'Learn More About Us',
  '/about',
  jsonb_build_object(
    'rating_badge', jsonb_build_object('value', '4.9★', 'label', 'Customer Rating'),
    'delivery_badge', jsonb_build_object('value', '24h', 'label', 'Fast Delivery'),
    'features', jsonb_build_array(
      jsonb_build_object('icon', 'shield', 'title', '100% Authentic', 'description', 'Only genuine products from verified distributors'),
      jsonb_build_object('icon', 'truck', 'title', 'Fast Delivery', 'description', 'Nationwide delivery with real-time tracking'),
      jsonb_build_object('icon', 'award', 'title', 'Warranty Included', 'description', 'Manufacturer warranty on all products')
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.10 Seed: Modern CTA Section content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, badge_text,
  cta_primary_text, cta_primary_url, cta_secondary_text, cta_secondary_url,
  metadata, is_active
) VALUES (
  'cta',
  'Ready to Upgrade Your Tech Experience?',
  'Start Shopping Today',
  'Browse our collection of premium tech accessories, all backed by warranty and fast delivery across Nepal.',
  'Start Shopping Today',
  'Shop Now',
  '/products',
  'Browse Categories',
  '/categories',
  jsonb_build_object(
    'trust_points', jsonb_build_array(
      'Free Delivery over Rs. 2000',
      'Cash on Delivery Available',
      'Manufacturer Warranty'
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.11 Seed: offers carousel (16:9 auto-sliding)
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, metadata, is_active, display_order
)
SELECT 'offers', 'Featured Offers', 'Hand-picked deals, refreshed every week',
  jsonb_build_object(
    'published', true,
    'slides', jsonb_build_array(
      jsonb_build_object('id', 'offer-1', 'badge', 'Best Seller', 'title', 'Fast 65W GaN Charger',
        'subtitle', 'Charge a laptop + phone simultaneously', 'cta_text', 'Shop Chargers',
        'cta_url', '/products?sort=newest', 'gradient', 'linear-gradient(135deg, #4f2f8a 0%, #7b4bd6 100%)'),
      jsonb_build_object('id', 'offer-2', 'badge', 'New Arrival', 'title', 'ANC Wireless Earbuds',
        'subtitle', 'Studio sound, all-day battery, active noise cancellation', 'cta_text', 'Shop Audio',
        'cta_url', '/products?sort=popular', 'gradient', 'linear-gradient(135deg, #0e7490 0%, #22b8cf 100%)'),
      jsonb_build_object('id', 'offer-3', 'badge', 'Bundle Deal', 'title', 'Cable & Adapter Kits',
        'subtitle', 'Braided cables + fast adapters for every device', 'cta_text', 'Shop Kits',
        'cta_url', '/products', 'gradient', 'linear-gradient(135deg, #374151 0%, #6b7280 100%)')
    )
  ),
  true, 10
WHERE NOT EXISTS (SELECT 1 FROM homepage_content WHERE section_type = 'offers');

-- ------------------------------------------------------------
-- 9.12 Seed: default ads row (Ad Cards manager)
-- ------------------------------------------------------------
INSERT INTO homepage_content (section_type, metadata, is_active, display_order)
SELECT 'ads',
  jsonb_build_object(
    'published', true,
    'ads', jsonb_build_array(
      jsonb_build_object('id', 'ad-1', 'image_url', '', 'link', '/blog'),
      jsonb_build_object('id', 'ad-2', 'image_url', '', 'link', 'https://example.com')
    )
  ),
  true, 11
WHERE NOT EXISTS (SELECT 1 FROM homepage_content WHERE section_type = 'ads');

-- ------------------------------------------------------------
-- 9.13 Seed: Privacy Policy content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, metadata, is_active
) VALUES (
  'privacy',
  'Privacy Policy',
  'How we protect and manage your personal data at Tech Accessories Nepal',
  'We respect your privacy and are committed to safeguarding your personal data in accordance with Nepal laws and modern digital security best practices.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object('heading', '1. Information We Collect',
        'content', 'We collect information you provide directly to us when you create an account, make a purchase, apply as a vendor, or communicate with our support team. This includes your name, email address, phone number, shipping and delivery address, and payment confirmation details.'),
      jsonb_build_object('heading', '2. How We Use Your Information',
        'content', 'Your personal data is used exclusively to fulfill orders, process payments via eSewa, Khalti, or Cash on Delivery, coordinate express shipping across Nepal, provide order status updates, prevent fraudulent transactions, and improve customer support.'),
      jsonb_build_object('heading', '3. Data Security and Sharing',
        'content', 'We do not sell, rent, or trade your personal information. We only share necessary delivery details with our verified logistics partners to ensure prompt package dispatch to your address. All payment processing is securely encrypted.'),
      jsonb_build_object('heading', '4. Your Rights and Preferences',
        'content', 'You have the right to access, update, or request deletion of your personal account data at any time through your account settings or by contacting our Kathmandu support team at support@techaccessoriesnepal.com.')
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.14 Seed: Terms of Service content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, metadata, is_active
) VALUES (
  'terms',
  'Terms of Service',
  'Terms governing the use of Tech Accessories Nepal platform and services',
  'By accessing or purchasing from Tech Accessories Nepal, you agree to comply with these terms, conditions, and store policies.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object('heading', '1. Platform Use & Account Registration',
        'content', 'You must provide accurate, current, and complete information during registration. You are responsible for safeguarding your login credentials and for all activities that occur under your account.'),
      jsonb_build_object('heading', '2. Product Sourcing & Genuine Warranty',
        'content', 'All items listed on Tech Accessories Nepal are sourced from authorized distributors and verified sellers. Each product is backed by its respective manufacturer warranty and serial verification.'),
      jsonb_build_object('heading', '3. Orders, Pricing & Payments',
        'content', 'Prices are listed in Nepalese Rupees (NPR) and include applicable taxes unless specified otherwise. We accept Cash on Delivery (COD), eSewa, Khalti, and direct bank transfers. We reserve the right to verify or cancel orders in cases of pricing discrepancies or suspected fraud.'),
      jsonb_build_object('heading', '4. Shipping & Delivery Timeline',
        'content', 'Kathmandu Valley orders are dispatched same-day or next-day. Nationwide deliveries across all 77 districts typically arrive within 2–5 business days depending on geography.'),
      jsonb_build_object('heading', '5. Vendor Obligations',
        'content', 'Approved vendors must maintain authentic inventory, honor platform warranty and return terms, and adhere to strict quality control guidelines.')
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ------------------------------------------------------------
-- 9.15 Seed: Returns & Refund Policy content
-- ------------------------------------------------------------
INSERT INTO homepage_content (
  section_type, title, subtitle, description, metadata, is_active
) VALUES (
  'returns',
  'Returns & Refund Policy',
  'Simple, transparent 7-day inspection and return guidelines',
  'Our return and exchange process is engineered for peace of mind. We stand behind the authenticity and quality of every product we ship.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object('heading', '1. 7-Day Return Window',
        'content', 'You have 7 full calendar days from the date of delivery to inspect your accessory and initiate a return or exchange request.'),
      jsonb_build_object('heading', '2. Return Eligibility Criteria',
        'content', 'Items must be returned in original condition with intact packaging, all included cables, accessories, manuals, and warranty cards. Products exhibiting physical damage, liquid ingress, or intentional tampering are ineligible.'),
      jsonb_build_object('heading', '3. Defective or Incorrect Items',
        'content', 'If an item arrives defective or does not match your order specifications, we will provide a complimentary courier pickup and immediate replacement dispatch or full refund.'),
      jsonb_build_object('heading', '4. Refund Processing Timeline',
        'content', 'Once the returned product is inspected and verified at our Kathmandu facility, refunds are processed within 24–48 hours directly to your eSewa, Khalti wallet, or bank account.'),
      jsonb_build_object('heading', '5. How to Initiate a Return',
        'content', 'Navigate to My Orders > Order Details in your account dashboard, click "Request Return / Support", or reach out directly to support@techaccessoriesnepal.com or +977-1-4567890.')
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- ============================================================================
-- PART 10 — ROW LEVEL SECURITY (BLOG + HOMEPAGE)
-- (consolidated from 20260819_blog_cms.sql and the homepage migrations)
-- ============================================================================

-- 10.1 Blog tables
ALTER TABLE public.blog_authors         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read published blog posts" ON public.blog_posts;
CREATE POLICY "Public can read published blog posts"
  ON public.blog_posts
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Public can read all blog categories" ON public.blog_categories;
CREATE POLICY "Public can read all blog categories"
  ON public.blog_categories
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can read all blog authors" ON public.blog_authors;
CREATE POLICY "Public can read all blog authors"
  ON public.blog_authors
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can read blog post categories" ON public.blog_post_categories;
CREATE POLICY "Public can read blog post categories"
  ON public.blog_post_categories
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage blog authors" ON public.blog_authors;
CREATE POLICY "Admins can manage blog authors"
  ON public.blog_authors
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can manage blog categories" ON public.blog_categories;
CREATE POLICY "Admins can manage blog categories"
  ON public.blog_categories
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can manage blog posts" ON public.blog_posts;
CREATE POLICY "Admins can manage blog posts"
  ON public.blog_posts
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins can manage blog post categories" ON public.blog_post_categories;
CREATE POLICY "Admins can manage blog post categories"
  ON public.blog_post_categories
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- 10.2 homepage_content
ALTER TABLE homepage_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS homepage_content_read_policy ON homepage_content;
CREATE POLICY homepage_content_read_policy ON homepage_content
  FOR SELECT
  USING (is_active = true);

-- Offers/ads expose visibility/publish state to the storefront via app code
-- (is_active + metadata.published), so they must stay readable even when an
-- admin has hidden them. Otherwise RLS would mask the row and defeat the
-- show/hide toggle.
DROP POLICY IF EXISTS homepage_content_offers_read_policy ON homepage_content;
CREATE POLICY homepage_content_offers_read_policy ON homepage_content
  FOR SELECT
  USING (section_type = 'offers' OR section_type = 'ads');

DROP POLICY IF EXISTS homepage_content_admin_policy ON homepage_content;
CREATE POLICY homepage_content_admin_policy ON homepage_content
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- ============================================================================
-- PART 11 — GRANTS
-- ============================================================================

GRANT SELECT ON homepage_content TO anon, authenticated;
GRANT ALL ON homepage_content TO authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT SELECT ON public.vendors TO anon, authenticated;

-- ============================================================================
-- PART 12 — SEED: DEFAULT BLOG AUTHOR
-- (consolidated from 20260819_blog_cms.sql)
-- ============================================================================

INSERT INTO public.blog_authors (name, slug, bio)
VALUES (
  'Tech Accessories Nepal',
  'tech-accessories-nepal',
  'Official blog author for Tech Accessories Nepal.'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- PART 13 — COMMENTS
-- ============================================================================

COMMENT ON TABLE public.profiles IS 'User profiles tied to auth.users; role drives admin/vendor permissions.';
COMMENT ON TABLE public.products IS 'Marketplace products; approval_status + vendor_id drive moderation and merchant isolation.';
COMMENT ON TABLE public.orders IS 'Orders; dual FK to auth.users and profiles so PostgREST can embed either.';
COMMENT ON TABLE public.blog_posts IS 'Stores blog articles with JSONB block content, publishing state, and SEO metadata.';
COMMENT ON TABLE public.homepage_content IS 'Stores dynamic content for homepage sections (offers, ads, stats, commitments, legal policies, etc.).';
COMMENT ON COLUMN public.homepage_content.section_type IS 'Type of homepage section (hero, stats, cta, features, offers, standards, commitments, ads, privacy, terms, returns)';
COMMENT ON COLUMN public.homepage_content.metadata IS 'Flexible JSON field for section-specific data (slides, ads, trust indicators, badges, stats, policy sections, etc.)';

-- ============================================================================
-- PART 14 — MARKETPLACE FINANCE / NOTIFICATIONS / MODERATION TABLES
-- (reconstructed from application usage; no prior DDL existed for these)
-- ============================================================================
-- These tables were exercised by the application code (lib/actions, components,
-- API routes) but had no CREATE TABLE statement anywhere in the repo. They are
-- added here idempotently so the whole schema lives in one file.

-- 14.0 Upgrade narrow CHECK constraints left over from the original schema so
-- existing databases match the full status enums the app writes.
ALTER TABLE public.vendors    DROP CONSTRAINT IF EXISTS vendors_status_check;
ALTER TABLE public.orders     DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.suborders  DROP CONSTRAINT IF EXISTS suborders_status_check;

ALTER TABLE public.vendors
  ADD CONSTRAINT vendors_status_check
  CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'suspended', 'blocked', 'expired'));

ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'confirmed', 'processing', 'partially_shipped', 'shipped', 'partially_delivered', 'delivered', 'completed', 'cancelled'));

ALTER TABLE public.suborders
  ADD CONSTRAINT suborders_status_check
  CHECK (status IN ('pending', 'accepted', 'processing', 'ready_for_delivery', 'out_for_delivery', 'delivered', 'cancelled'));

-- 14.1 Enhance tables so FINANCIAL + QC + MODERATION flows work exactly as the
-- app expects. All additions are ADD COLUMN IF NOT EXISTS to preserve data.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS condition TEXT NOT NULL DEFAULT 'new'
    CHECK (condition IN ('new', 'refurbished', 'used')),
  ADD COLUMN IF NOT EXISTS warranty TEXT,
  ADD COLUMN IF NOT EXISTS video_url TEXT,
  ADD COLUMN IF NOT EXISTS delivery_info TEXT,
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS variants JSONB,
  ADD COLUMN IF NOT EXISTS product_status TEXT NOT NULL DEFAULT 'published'
    CHECK (product_status IN ('draft', 'pending', 'qc_changes_requested', 'qc_rejected',
                              'approved', 'published', 'unpublished', 'suspended', 'deleted')),
  ADD COLUMN IF NOT EXISTS qc_notes TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_products_is_deleted     ON public.products(is_deleted);
CREATE INDEX IF NOT EXISTS idx_products_product_status ON public.products(product_status);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_method TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.suborders
  ADD COLUMN IF NOT EXISTS delivery_charge DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_delivery_time TEXT,
  ADD COLUMN IF NOT EXISTS delivery_area TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS images TEXT[],
  ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP WITH TIME ZONE;

-- 14.2 seller_wallets ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_earned DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_withdrawn DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_commission_paid DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14.3 payouts ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'processing', 'completed', 'failed', 'cancelled')),
  payment_method TEXT,
  payment_reference TEXT,
  notes TEXT,
  processed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payouts_vendor_id ON public.payouts(vendor_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status    ON public.payouts(status);

-- 14.4 financial_ledger (immutable ledger of wallet-affecting transactions) ---
CREATE TABLE IF NOT EXISTS public.financial_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  suborder_id UUID REFERENCES public.suborders(id) ON DELETE SET NULL,
  type TEXT NOT NULL
    CHECK (type IN ('sale', 'commission', 'refund', 'payout', 'adjustment', 'reversal')),
  amount DECIMAL(12,2) NOT NULL,
  balance_after DECIMAL(12,2) NOT NULL,
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_financial_ledger_vendor_id ON public.financial_ledger(vendor_id);
CREATE INDEX IF NOT EXISTS idx_financial_ledger_created_at ON public.financial_ledger(created_at);

-- 14.5 notifications ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT,
  type TEXT NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'order', 'product', 'review', 'payment', 'system')),
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id   ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read   ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at);

-- 14.6 order_events (audit trail per order / suborder status change) ----------
CREATE TABLE IF NOT EXISTS public.order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  suborder_id UUID REFERENCES public.suborders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  old_status TEXT,
  new_status TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_events_order_id   ON public.order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_suborder_id ON public.order_events(suborder_id);

-- 14.7 promo_codes ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promo_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL,
  min_order_amount DECIMAL(10,2),
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON public.promo_codes(code);

-- 14.8 category_requests ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.category_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  requested_name TEXT NOT NULL,
  description TEXT,
  parent_category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (vendor_id, requested_name, status)
);

-- 14.9 product_quality_checks -------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_quality_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  submitted_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_notes TEXT,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_qc_product_id ON public.product_quality_checks(product_id);

-- 14.10 review_replies --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.review_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (review_id, vendor_id)
);

-- 14.11 review_reports --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.review_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  reported_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL
    CHECK (reason IN ('spam', 'inappropriate', 'fake', 'offensive', 'fraud',
                      'irrelevant', 'personal_info', 'other')),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (review_id, reported_by)
);

-- 14.12 seller_verifications --------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  pan_verified BOOLEAN NOT NULL DEFAULT FALSE,
  vat_verified BOOLEAN NOT NULL DEFAULT FALSE,
  business_verified BOOLEAN NOT NULL DEFAULT FALSE,
  overall_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (overall_status IN ('unverified', 'partial', 'verified')),
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14.13 seller_documents ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL
    CHECK (document_type IN ('pan', 'vat', 'business_registration', 'other')),
  file_url TEXT NOT NULL,
  original_filename TEXT,
  file_size_bytes BIGINT,
  mime_type TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_documents_vendor_id ON public.seller_documents(vendor_id);

-- 14.14 seller_promotions -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  promotion_type TEXT NOT NULL
    CHECK (promotion_type IN ('trial', 'campaign', 'custom')),
  commission_rate NUMERIC(5,2) NOT NULL,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'expired', 'cancelled')),
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_promotions_vendor_id ON public.seller_promotions(vendor_id);

-- 14.15 audit_logs ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_value JSONB,
  new_value JSONB,
  metadata JSONB,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON public.audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_id   ON public.audit_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action      ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at  ON public.audit_logs(created_at);

-- 14.16 seller_fees (fee configuration per seller) ----------------------------
CREATE TABLE IF NOT EXISTS public.seller_fees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  fee_type TEXT NOT NULL
    CHECK (fee_type IN ('commission', 'listing', 'shipping', 'promotion', 'other')),
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 14.17 commission_rules ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('percentage', 'fixed', 'tiered')),
  rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  min_amount DECIMAL(10,2),
  max_amount DECIMAL(10,2),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- PART 15 — HELPER FUNCTIONS + RPCs used by the application
-- ============================================================================

-- ============================================================================
-- PART 14.18 — PHASE 1 MISSING TABLES (brands, navigation, maker_projects,
--              homepage_sections) + schema reconciliation
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  logo_url TEXT,
  meta_title TEXT,
  meta_description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.navigation_menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES public.navigation_menus(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.navigation_items(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'link'
    CHECK (type IN ('link', 'category', 'brand', 'category_menu', 'brand_menu', 'group', 'divider')),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  url TEXT,
  badge TEXT,
  opens_in_new_tab BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.maker_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  subtitle TEXT,
  description TEXT,
  hero_image TEXT,
  difficulty TEXT NOT NULL DEFAULT 'Beginner'
    CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  steps JSONB DEFAULT '[]'::jsonb,
  component_product_ids TEXT[] DEFAULT '{}',
  skill_tags TEXT[] DEFAULT '{}',
  meta_title TEXT,
  meta_description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  section_type TEXT NOT NULL,
  title TEXT,
  eyebrow TEXT,
  description TEXT,
  source TEXT NOT NULL DEFAULT 'auto'
    CHECK (source IN ('auto', 'manual', 'hybrid')),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  product_ids TEXT[],
  excluded_product_ids TEXT[],
  product_count INTEGER NOT NULL DEFAULT 8,
  layout TEXT,
  cta_text TEXT,
  cta_url TEXT,
  show_title BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_maker BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS maker_group TEXT;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS og_image TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[],
  ADD COLUMN IF NOT EXISTS related_products TEXT[],
  ADD COLUMN IF NOT EXISTS related_categories TEXT[];

ALTER TABLE public.homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE public.homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'ads', 'privacy', 'terms', 'returns',
    'promo_bar', 'trust_strip', 'testimonials', 'footer',
    'category_discovery', 'best_sellers', 'trending',
    'popular_category', 'popular_brand', 'deals',
    'new_arrivals', 'student_maker', 'articles', 'trust'
  ));

INSERT INTO public.homepage_sections (section_key, section_type, title, source, is_active, display_order) VALUES
  ('hero',                    'hero',              NULL,                 'auto', TRUE,  0),
  ('category_discovery',      'category_discovery','Shop by Category',   'auto', TRUE,  1),
  ('best_sellers',            'best_sellers',      'Best Sellers',       'auto', TRUE,  2),
  ('trending',                'trending',          'Trending Now',       'auto', TRUE,  3),
  ('popular_category',        'popular_category',  'Popular Categories', 'auto', TRUE,  4),
  ('popular_brand',           'popular_brand',     'Popular Brands',     'auto', TRUE,  5),
  ('deals',                   'deals',             'Deals & Offers',     'auto', TRUE,  6),
  ('new_arrivals',            'new_arrivals',      'New Arrivals',       'auto', TRUE,  7),
  ('student_maker',           'student_maker',     'Student Maker Zone', 'auto', TRUE,  8),
  ('articles',                'articles',          'Tech Guides & News', 'auto', TRUE,  9),
  ('testimonials',            'testimonials',      NULL,                 'auto', TRUE,  10),
  ('trust',                   'trust',             NULL,                 'auto', TRUE,  11),
  ('cta',                     'cta',               NULL,                 'auto', TRUE,  12)
ON CONFLICT (section_key) DO NOTHING;

INSERT INTO public.navigation_menus (key, name, description, is_active)
VALUES ('main', 'Main Navigation', 'Primary storefront navigation', TRUE)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.brands            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_menus   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maker_projects     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "brands_public_read" ON public.brands;
CREATE POLICY "brands_public_read" ON public.brands
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "brands_admin_all" ON public.brands;
CREATE POLICY "brands_admin_all" ON public.brands
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "navigation_public_read" ON public.navigation_menus;
CREATE POLICY "navigation_public_read" ON public.navigation_menus
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "navigation_admin_all" ON public.navigation_menus;
CREATE POLICY "navigation_admin_all" ON public.navigation_menus
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "nav_items_public_read" ON public.navigation_items;
CREATE POLICY "nav_items_public_read" ON public.navigation_items
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "nav_items_admin_all" ON public.navigation_items;
CREATE POLICY "nav_items_admin_all" ON public.navigation_items
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "maker_projects_public_read" ON public.maker_projects;
CREATE POLICY "maker_projects_public_read" ON public.maker_projects
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "maker_projects_admin_all" ON public.maker_projects;
CREATE POLICY "maker_projects_admin_all" ON public.maker_projects
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "homepage_sections_public_read" ON public.homepage_sections;
CREATE POLICY "homepage_sections_public_read" ON public.homepage_sections
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "homepage_sections_admin_all" ON public.homepage_sections;
CREATE POLICY "homepage_sections_admin_all" ON public.homepage_sections
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

CREATE INDEX IF NOT EXISTS idx_brands_slug ON public.brands(slug);
CREATE INDEX IF NOT EXISTS idx_nav_items_menu ON public.navigation_items(menu_id);
CREATE INDEX IF NOT EXISTS idx_nav_items_parent ON public.navigation_items(parent_id);
CREATE INDEX IF NOT EXISTS idx_homepage_sections_type ON public.homepage_sections(section_type);
CREATE INDEX IF NOT EXISTS idx_homepage_sections_display ON public.homepage_sections(display_order);

GRANT SELECT ON public.brands, public.navigation_menus, public.navigation_items,
  public.maker_projects, public.homepage_sections TO anon, authenticated;
GRANT ALL ON public.brands, public.navigation_menus, public.navigation_items,
  public.maker_projects, public.homepage_sections TO authenticated;

-- 15.1 create_audit_log — SECURITY DEFINER so any authenticated actor can log
-- without direct table grants; derives actor identity from auth.
CREATE OR REPLACE FUNCTION public.create_audit_log(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT,
  p_old_value TEXT DEFAULT NULL,
  p_new_value TEXT DEFAULT NULL,
  p_metadata TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_email TEXT;
  v_role TEXT;
BEGIN
  SELECT p.email, p.role INTO v_email, v_role
  FROM public.profiles p
  WHERE p.id = v_user_id;

  INSERT INTO public.audit_logs
    (actor_id, actor_email, actor_role, action, entity_type, entity_id,
     old_value, new_value, metadata)
  VALUES
    (v_user_id, v_email, v_role, p_action, p_entity_type, p_entity_id,
     p_old_value::JSONB, p_new_value::JSONB, p_metadata::JSONB);
END;
$$;

-- 15.2 credit_vendor_wallet — atomic wallet credit + ledger append
CREATE OR REPLACE FUNCTION public.credit_vendor_wallet(
  p_vendor_id UUID,
  p_amount NUMERIC,
  p_order_id UUID DEFAULT NULL,
  p_suborder_id UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_type TEXT DEFAULT 'sale',
  p_metadata TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance NUMERIC;
BEGIN
  INSERT INTO public.seller_wallets (vendor_id, balance, total_earned)
  VALUES (p_vendor_id, p_amount, p_amount)
  ON CONFLICT (vendor_id)
  DO UPDATE SET
    balance = public.seller_wallets.balance + p_amount,
    total_earned = public.seller_wallets.total_earned + p_amount,
    updated_at = NOW()
  RETURNING public.seller_wallets.balance INTO v_balance;

  IF v_balance IS NULL THEN
    SELECT balance INTO v_balance FROM public.seller_wallets WHERE vendor_id = p_vendor_id;
  END IF;

  INSERT INTO public.financial_ledger
    (vendor_id, order_id, suborder_id, type, amount, balance_after, description, metadata)
  VALUES
    (p_vendor_id, p_order_id, p_suborder_id, p_type, p_amount, v_balance, p_description, p_metadata::JSONB);
END;
$$;

-- 15.3 debit_vendor_wallet — atomic wallet debit with insufficient-funds guard
CREATE OR REPLACE FUNCTION public.debit_vendor_wallet(
  p_vendor_id UUID,
  p_amount NUMERIC,
  p_order_id UUID DEFAULT NULL,
  p_suborder_id UUID DEFAULT NULL,
  p_description TEXT DEFAULT NULL,
  p_type TEXT DEFAULT 'commission',
  p_metadata TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance NUMERIC;
BEGIN
  UPDATE public.seller_wallets
  SET balance = public.seller_wallets.balance - p_amount,
      total_withdrawn = CASE WHEN p_type = 'payout'
                              THEN public.seller_wallets.total_withdrawn + p_amount
                              ELSE public.seller_wallets.total_withdrawn END,
      total_commission_paid = CASE WHEN p_type = 'commission'
                                   THEN public.seller_wallets.total_commission_paid + p_amount
                                   ELSE public.seller_wallets.total_commission_paid END,
      updated_at = NOW()
  WHERE vendor_id = p_vendor_id
    AND balance >= p_amount
  RETURNING public.seller_wallets.balance INTO v_balance;

  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'Insufficient wallet balance for vendor %', p_vendor_id;
  END IF;

  INSERT INTO public.financial_ledger
    (vendor_id, order_id, suborder_id, type, amount, balance_after, description, metadata)
  VALUES
    (p_vendor_id, p_order_id, p_suborder_id, p_type, -p_amount, v_balance, p_description, p_metadata::JSONB);
END;
$$;

-- 15.4 increment_blog_views — atomic view counter increment
CREATE OR REPLACE FUNCTION public.increment_blog_views(p_post_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.blog_posts
  SET view_count = view_count + 1
  WHERE id = p_post_id;
END;
$$;

-- 15.5 decrement_stock — atomic stock reservation with insufficient-stock guard
CREATE OR REPLACE FUNCTION public.decrement_stock(p_product_id UUID, p_quantity INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.products
  SET stock_quantity = stock_quantity - p_quantity,
      updated_at = NOW()
  WHERE id = p_product_id
    AND stock_quantity >= p_quantity;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient stock for product %', p_product_id;
  END IF;
END;
$$;

-- 15.6 increment_stock — atomic stock restore (cancellation / rollback)
CREATE OR REPLACE FUNCTION public.increment_stock(p_product_id UUID, p_quantity INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.products
  SET stock_quantity = stock_quantity + p_quantity,
      updated_at = NOW()
  WHERE id = p_product_id;
END;
$$;

-- 15.7 transition_product_status — guarded product status transitions
CREATE OR REPLACE FUNCTION public.transition_product_status(
  p_product_id UUID,
  p_new_status TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current TEXT;
BEGIN
  SELECT product_status INTO v_current FROM public.products WHERE id = p_product_id;

  IF v_current IS NULL THEN
    RAISE EXCEPTION 'Product % not found', p_product_id;
  END IF;

  -- Prevent illegal regressions from live/published states.
  IF v_current IN ('approved', 'published')
     AND p_new_status IN ('draft', 'pending', 'qc_changes_requested', 'qc_rejected') THEN
    RAISE EXCEPTION 'Cannot move product from % back to %', v_current, p_new_status;
  END IF;

  UPDATE public.products
  SET product_status = p_new_status,
      updated_at = NOW()
  WHERE id = p_product_id;

  -- Publish implies activate; draft/pending implies visible to admin flows only.
  IF p_new_status = 'published' THEN
    UPDATE public.products
    SET is_active = TRUE, approval_status = 'approved'
    WHERE id = p_product_id;
  ELSIF p_new_status IN ('unpublished', 'suspended') THEN
    UPDATE public.products SET is_active = FALSE WHERE id = p_product_id;
  END IF;
END;
$$;

-- ============================================================================
-- PART 16 — RLS FOR NEW TABLES
-- ============================================================================

ALTER TABLE public.seller_wallets        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_ledger      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_requests     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_quality_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_replies        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_reports        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_verifications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_documents      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_promotions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_fees           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_rules      ENABLE ROW LEVEL SECURITY;

-- notifications: users read/update only their own
DROP POLICY IF EXISTS "notifications_read_own" ON public.notifications;
CREATE POLICY "notifications_read_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_system" ON public.notifications;
CREATE POLICY "notifications_insert_system" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- audit_logs: readable by admins, insertable via SECURITY DEFINER RPC
DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.check_admin_role(auth.uid()));

-- payout + finance: only admins select/update (vendor writes go through RPCs)
DROP POLICY IF EXISTS "payouts_admin_all" ON public.payouts;
CREATE POLICY "payouts_admin_all" ON public.payouts
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "finance_admin_read" ON public.financial_ledger;
CREATE POLICY "finance_admin_read" ON public.financial_ledger
  FOR SELECT TO authenticated
  USING (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "wallet_admin_read" ON public.seller_wallets;
CREATE POLICY "wallet_admin_read" ON public.seller_wallets
  FOR SELECT TO authenticated
  USING (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "wallet_vendor_read_own" ON public.seller_wallets;
CREATE POLICY "wallet_vendor_read_own" ON public.seller_wallets
  FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));

-- moderation tables: admin select/manage, users insert their own
DROP POLICY IF EXISTS "category_requests_admin_all" ON public.category_requests;
CREATE POLICY "category_requests_admin_all" ON public.category_requests
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "category_requests_vendor_insert" ON public.category_requests;
CREATE POLICY "category_requests_vendor_insert" ON public.category_requests
  FOR INSERT TO authenticated
  WITH CHECK (vendor_id = public.get_vendor_id(auth.uid()));

DROP POLICY IF EXISTS "product_qc_admin_all" ON public.product_quality_checks;
CREATE POLICY "product_qc_admin_all" ON public.product_quality_checks
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "product_qc_vendor_insert" ON public.product_quality_checks;
CREATE POLICY "product_qc_vendor_insert" ON public.product_quality_checks
  FOR INSERT TO authenticated
  WITH CHECK (submitted_by = auth.uid());

DROP POLICY IF EXISTS "review_replies_public_read" ON public.review_replies;
CREATE POLICY "review_replies_public_read" ON public.review_replies
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "review_replies_vendor_insert" ON public.review_replies;
CREATE POLICY "review_replies_vendor_insert" ON public.review_replies
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "review_reports_admin_all" ON public.review_reports;
CREATE POLICY "review_reports_admin_all" ON public.review_reports
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "review_reports_user_insert" ON public.review_reports;
CREATE POLICY "review_reports_user_insert" ON public.review_reports
  FOR INSERT TO authenticated
  WITH CHECK (reported_by = auth.uid());

-- seller verifications / documents / promotions: admin manage, vendor read own
DROP POLICY IF EXISTS "seller_verifications_admin_all" ON public.seller_verifications;
CREATE POLICY "seller_verifications_admin_all" ON public.seller_verifications
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "seller_documents_admin_all" ON public.seller_documents;
CREATE POLICY "seller_documents_admin_all" ON public.seller_documents
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "seller_documents_vendor_read_own" ON public.seller_documents;
CREATE POLICY "seller_documents_vendor_read_own" ON public.seller_documents
  FOR SELECT TO authenticated
  USING (vendor_id = public.get_vendor_id(auth.uid()));

DROP POLICY IF EXISTS "seller_promotions_admin_all" ON public.seller_promotions;
CREATE POLICY "seller_promotions_admin_all" ON public.seller_promotions
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "seller_fees_admin_all" ON public.seller_fees;
CREATE POLICY "seller_fees_admin_all" ON public.seller_fees
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

DROP POLICY IF EXISTS "commission_rules_public_read" ON public.commission_rules;
CREATE POLICY "commission_rules_public_read" ON public.commission_rules
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "commission_rules_admin_all" ON public.commission_rules;
CREATE POLICY "commission_rules_admin_all" ON public.commission_rules
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

-- promo_codes: public read of active codes via API
DROP POLICY IF EXISTS "promo_codes_public_read" ON public.promo_codes;
CREATE POLICY "promo_codes_public_read" ON public.promo_codes
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- order_events: readable by order participant + admin
DROP POLICY IF EXISTS "order_events_admin_all" ON public.order_events;
CREATE POLICY "order_events_admin_all" ON public.order_events
  FOR ALL TO authenticated
  USING (public.check_admin_role(auth.uid()))
  WITH CHECK (public.check_admin_role(auth.uid()));

-- ============================================================================
-- PART 17 — GRANTS FOR NEW TABLES
-- ============================================================================

GRANT SELECT, INSERT, UPDATE, DELETE ON public.seller_wallets,
  public.payouts,
  public.financial_ledger,
  public.notifications,
  public.order_events,
  public.promo_codes,
  public.category_requests,
  public.product_quality_checks,
  public.review_replies,
  public.review_reports,
  public.seller_verifications,
  public.seller_documents,
  public.seller_promotions,
  public.audit_logs,
  public.seller_fees,
  public.commission_rules TO authenticated;
GRANT SELECT ON public.review_replies, public.commission_rules, public.promo_codes TO anon;

-- ============================================================================
-- PART 18 — COMMENTS
-- ============================================================================

COMMENT ON TABLE public.seller_wallets IS 'Per-vendor wallet balances; mutated atomically via credit_vendor_wallet / debit_vendor_wallet RPCs.';
COMMENT ON TABLE public.payouts IS 'Vendor payout requests; status + processed_by/at managed by admins.';
COMMENT ON TABLE public.financial_ledger IS 'Immutable record of every wallet-affecting transaction with running balance.';
COMMENT ON TABLE public.notifications IS 'In-app notifications targeted at a user; is_read drives unread counts.';
COMMENT ON TABLE public.order_events IS 'Chronological audit trail of order/suborder status transitions.';
COMMENT ON TABLE public.promo_codes IS 'Discount promo codes (percentage or fixed) with usage limits and expiry.';
COMMENT ON TABLE public.category_requests IS 'Vendor requests to create new product categories, moderated by admins.';
COMMENT ON TABLE public.product_quality_checks IS 'Quality-control review records for vendor-submitted products.';
COMMENT ON TABLE public.review_replies IS 'Vendor replies to customer reviews (one reply per vendor per review).';
COMMENT ON TABLE public.review_reports IS 'Reports of problematic reviews, triaged by admins.';
COMMENT ON TABLE public.seller_verifications IS 'Rolled-up verification state (PAN/VAT/business) per vendor.';
COMMENT ON TABLE public.seller_documents IS 'Uploaded business verification documents per vendor.';
COMMENT ON TABLE public.seller_promotions IS 'Commission promotions (trial/campaign/custom) applied to sellers.';
COMMENT ON TABLE public.audit_logs IS 'Admin audit trail for sensitive actions; written via create_audit_log RPC.';

-- 18.1 RPC execution grants (match the helper-function grant style above)
GRANT EXECUTE ON FUNCTION public.create_audit_log(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.credit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.debit_vendor_wallet(UUID, NUMERIC, UUID, UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_blog_views(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_stock(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.increment_stock(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_product_status(UUID, TEXT) TO authenticated;