-- Migration: Widen homepage_content section_type + seed remaining content sections
-- Created: 2026-09-01
-- Description: Ensures the homepage_content CHECK constraint allows every section type the
-- admin managers rely on (offers, standards, commitments, privacy, terms, returns) and
-- seeds default rows. Idempotent — safe to run after the base homepage_content migration.

ALTER TABLE homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'privacy', 'terms', 'returns'
  ));

-- Seed default offers section (only if not already present)
INSERT INTO homepage_content (section_type, title, subtitle, metadata, is_active, display_order)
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
