-- ============================================================================
-- PRODUCT VARIANTS SUPPORT
-- ============================================================================
-- Adds variant selection tracking to cart_items and order_items tables
-- Run date: 2026-09-02
--
-- On a brand-new database this file runs before 20260903 creates the tables, so
-- it skips itself; 20261213 adds the same columns and index.

DO $migration$
BEGIN
IF to_regclass('public.cart_items') IS NULL THEN
  RETURN;
END IF;

-- Add variant_selections column to cart_items
-- This stores the selected variant options as JSONB (e.g. {"Color": "Red", "RAM": "8GB"})
IF TRUE THEN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'cart_items' AND column_name = 'variant_selections'
  ) THEN
    ALTER TABLE public.cart_items ADD COLUMN variant_selections JSONB DEFAULT NULL;
  END IF;
END IF;

-- Add variant_selections column to order_items
-- This preserves what variants were selected when the order was placed
IF TRUE THEN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'variant_selections'
  ) THEN
    ALTER TABLE public.order_items ADD COLUMN variant_selections JSONB DEFAULT NULL;
  END IF;
END IF;

-- Update the cart_items unique constraint to include variant_selections
-- This allows the same product with different variants to be separate cart items
ALTER TABLE public.cart_items DROP CONSTRAINT IF EXISTS cart_items_user_id_product_id_key;

-- Create a new unique index that includes variant_selections
-- Using md5 hash of variant_selections to create a composite unique constraint
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_product_variants_unique
ON public.cart_items (user_id, product_id, md5(COALESCE(variant_selections::text, '')));

-- Add an index on variant_selections for faster queries
CREATE INDEX IF NOT EXISTS idx_cart_items_variant_selections
ON public.cart_items USING gin (variant_selections);

CREATE INDEX IF NOT EXISTS idx_order_items_variant_selections
ON public.order_items USING gin (variant_selections);

-- Add comment explaining the variant_selections format
COMMENT ON COLUMN public.cart_items.variant_selections IS
'Selected product variants as JSON object. Example: {"Color": "Red", "RAM": "8GB", "Storage": "256GB"}';

COMMENT ON COLUMN public.order_items.variant_selections IS
'Selected product variants as JSON object, preserved from cart at time of order. Example: {"Color": "Red", "RAM": "8GB"}';
END
$migration$;
