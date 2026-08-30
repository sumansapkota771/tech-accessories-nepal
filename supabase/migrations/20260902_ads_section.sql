-- Migration: Allow 'ads' section type + seed default ads row
-- Created: 2026-09-02
-- Description: Widen the homepage_content CHECK constraint to allow the new 'ads'
-- section type used by the Ad Cards manager, and seed a default empty published row.

ALTER TABLE homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'ads', 'privacy', 'terms', 'returns'
  ));

-- Seed default ads section (only if not already present)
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
