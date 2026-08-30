-- Migration: Homepage Content Management
-- Created: 2026-08-28
-- Description: Create tables for managing homepage hero section and other dynamic content

-- Create homepage_content table for managing hero section and other homepage elements
CREATE TABLE IF NOT EXISTS homepage_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  section_type TEXT NOT NULL CHECK (section_type IN ('hero', 'stats', 'cta', 'features')),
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

-- Create indexes
CREATE INDEX idx_homepage_content_section ON homepage_content(section_type);
CREATE INDEX idx_homepage_content_active ON homepage_content(is_active);
CREATE INDEX idx_homepage_content_order ON homepage_content(display_order);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_homepage_content_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER homepage_content_updated_at
  BEFORE UPDATE ON homepage_content
  FOR EACH ROW
  EXECUTE FUNCTION update_homepage_content_updated_at();

-- Insert default hero section content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  primary_image_url,
  badge_text,
  cta_primary_text,
  cta_primary_url,
  cta_secondary_text,
  cta_secondary_url,
  metadata,
  is_active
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
);

-- Insert default stats section content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  metadata,
  is_active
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
);

-- Create RLS policies
ALTER TABLE homepage_content ENABLE ROW LEVEL SECURITY;

-- Allow public read access to active content
CREATE POLICY homepage_content_read_policy ON homepage_content
  FOR SELECT
  USING (is_active = true);

-- Allow admins to manage content
CREATE POLICY homepage_content_admin_policy ON homepage_content
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Grant permissions
GRANT SELECT ON homepage_content TO anon, authenticated;
GRANT ALL ON homepage_content TO authenticated;

-- Comments
COMMENT ON TABLE homepage_content IS 'Stores dynamic content for homepage sections including hero, stats, CTA, etc.';
COMMENT ON COLUMN homepage_content.section_type IS 'Type of homepage section (hero, stats, cta, features)';
COMMENT ON COLUMN homepage_content.metadata IS 'Flexible JSON field for section-specific data (trust indicators, badges, stats, etc.)';
