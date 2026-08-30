-- Migration: Offers / Featured Carousel Section
-- Created: 2026-08-30
-- Description: Add a 16:9 auto-sliding offers carousel section managed from the superadmin panel,
-- with publish + show/hide controls. Extends homepage_content with the 'offers' section type.

-- 1) Widen the section_type CHECK constraint to allow 'offers'
ALTER TABLE homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN ('hero', 'stats', 'cta', 'features', 'offers'));

-- 2) Insert a default (mock-seeded) offers section.
--    is_active            -> whether the section is currently shown/hidden on the storefront
--    metadata.published   -> independent publish flag
--    metadata.slides      -> ordered array of offer slides
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  metadata,
  is_active,
  display_order
) VALUES (
  'offers',
  'Featured Offers',
  'Hand-picked deals, refreshed every week',
  jsonb_build_object(
    'published', true,
    'slides', jsonb_build_array(
      jsonb_build_object(
        'id', 'offer-1',
        'badge', 'Best Seller',
        'title', 'Fast 65W GaN Charger',
        'subtitle', 'Charge a laptop + phone simultaneously',
        'cta_text', 'Shop Chargers',
        'cta_url', '/products?sort=newest',
        'gradient', 'linear-gradient(135deg, #4f2f8a 0%, #7b4bd6 100%)'
      ),
      jsonb_build_object(
        'id', 'offer-2',
        'badge', 'New Arrival',
        'title', 'ANC Wireless Earbuds',
        'subtitle', 'Studio sound, all-day battery, active noise cancellation',
        'cta_text', 'Shop Audio',
        'cta_url', '/products?sort=popular',
        'gradient', 'linear-gradient(135deg, #0e7490 0%, #22b8cf 100%)'
      ),
      jsonb_build_object(
        'id', 'offer-3',
        'badge', 'Bundle Deal',
        'title', 'Cable & Adapter Kits',
        'subtitle', 'Braided cables + fast adapters for every device',
        'cta_text', 'Shop Kits',
        'cta_url', '/products',
        'gradient', 'linear-gradient(135deg, #374151 0%, #6b7280 100%)'
      )
    )
  ),
  true,
  10
);

-- 3) Ensure RLS / grants cover the new rows (re-applied idempotently).
ALTER TABLE homepage_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS homepage_content_read_policy ON homepage_content;
CREATE POLICY homepage_content_read_policy ON homepage_content
  FOR SELECT
  USING (is_active = true);

-- The offers carousel exposes its visibility/publish state to the storefront via
-- app code (is_active + metadata.published), so it must remain readable even when
-- an admin has hidden it. Otherwise RLS would mask the row and defeat the toggle.
DROP POLICY IF EXISTS homepage_content_offers_read_policy ON homepage_content;
CREATE POLICY homepage_content_offers_read_policy ON homepage_content
  FOR SELECT
  USING (section_type = 'offers');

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

GRANT SELECT ON homepage_content TO anon, authenticated;
GRANT ALL ON homepage_content TO authenticated;
