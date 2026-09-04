-- ============================================================================
-- ORDER CHAT SYSTEM — buyer ⇄ vendor (admin can view + post)
-- ============================================================================

-- 20260904_order_chat.sql
-- Adds order_messages table, RLS, and realtime publication.
-- Idempotent: safe to re-run.

-- Messages table: one conversation per (order_id, vendor_id) pair
CREATE TABLE IF NOT EXISTS public.order_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id UUID NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  suborder_id UUID REFERENCES public.suborders(id) ON DELETE SET NULL,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('buyer', 'vendor', 'admin')),
  body TEXT NOT NULL,
  attachments JSONB,
  read_by_buyer_at TIMESTAMP WITH TIME ZONE,
  read_by_vendor_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_messages_order_vendor
  ON public.order_messages(order_id, vendor_id, created_at);
CREATE INDEX IF NOT EXISTS idx_order_messages_sender
  ON public.order_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_order_messages_unread_buyer
  ON public.order_messages(order_id, vendor_id)
  WHERE read_by_buyer_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_order_messages_unread_vendor
  ON public.order_messages(order_id, vendor_id)
  WHERE read_by_vendor_at IS NULL;

-- RLS: buyer, vendor, admin can read; only the sender can insert with correct role
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_messages_select_participant" ON public.order_messages;
CREATE POLICY "order_messages_select_participant" ON public.order_messages
  FOR SELECT TO authenticated
  USING (
    -- Buyer owns the order
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_messages.order_id AND orders.user_id = auth.uid())
    OR
    -- Vendor owns the suborder (via vendor_id match)
    vendor_id = public.get_vendor_id(auth.uid())
    OR
    -- Admin
    public.check_admin_role(auth.uid())
  );

DROP POLICY IF EXISTS "order_messages_insert_own" ON public.order_messages;
CREATE POLICY "order_messages_insert_own" ON public.order_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND (
      -- Buyer sending: must own the order
      (sender_role = 'buyer' AND EXISTS (
        SELECT 1 FROM public.orders WHERE orders.id = order_messages.order_id AND orders.user_id = auth.uid()
      ))
      OR
      -- Vendor sending: vendor_id must match their vendor record
      (sender_role = 'vendor' AND vendor_id = public.get_vendor_id(auth.uid()))
      OR
      -- Admin sending: user must be admin
      (sender_role = 'admin' AND public.check_admin_role(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "order_messages_update_own" ON public.order_messages;
CREATE POLICY "order_messages_update_own" ON public.order_messages
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid())
  WITH CHECK (sender_id = auth.uid());

-- Realtime publication (add to existing subscription; guarded for re-runs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'order_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.order_messages;
  END IF;
EXCEPTION
  WHEN undefined_object THEN
    -- supabase_realtime publication not present (non-Supabase env); skip
    NULL;
END $$;

-- Keep updated_at fresh (reuses the shared trigger fn from the base migration)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_updated_at') THEN
    DROP TRIGGER IF EXISTS set_order_messages_updated_at ON public.order_messages;
    CREATE TRIGGER set_order_messages_updated_at
      BEFORE UPDATE ON public.order_messages
      FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
  END IF;
END $$;

-- Grant access
GRANT SELECT, INSERT, UPDATE ON public.order_messages TO authenticated;

-- ============================================================================
-- FIX: order_events RLS — buyer + vendor should see the timeline
-- ============================================================================

-- The current RLS only allows admins to see order_events. Add a policy for
-- buyers (order owner) and vendors (participating suborder vendor).

DROP POLICY IF EXISTS "order_events_participant_read" ON public.order_events;
CREATE POLICY "order_events_participant_read" ON public.order_events
  FOR SELECT TO authenticated
  USING (
    -- Buyer: can see events for orders they own
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_events.order_id AND orders.user_id = auth.uid()
    )
    OR
    -- Vendor: can see events for any suborder in this order that they manage
    EXISTS (
      SELECT 1 FROM public.suborders
      WHERE suborders.order_id = order_events.order_id
      AND suborders.vendor_id = public.get_vendor_id(auth.uid())
    )
    OR
    -- Admin: can see all
    public.check_admin_role(auth.uid())
  );

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE public.order_messages IS 'Real-time chat between buyer and vendor on an order. Admin can observe and post as support.';
COMMENT ON COLUMN public.order_messages.sender_role IS 'buyer, vendor, or admin — determines who can send and who sees read receipts.';
