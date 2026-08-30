-- ============================================================================
-- TECH ACCESSORIES NEPAL — FULL DATABASE SETUP
-- ============================================================================
-- Unified, idempotent migration consolidating every previous migration:
--   • 20260819_blog_cms.sql
--   • 20260828_homepage_content.sql
--   • 20260828_expanded_site_content.sql
--   • 20260830_offers_section.sql
--   • 20260901_homepage_section_types.sql
--   • 20260902_ads_section.sql
--
-- Safe to run on a fresh database OR an existing one that has some/all of the
-- earlier migrations applied. Everything is guarded (IF NOT EXISTS, ON CONFLICT,
-- WHERE NOT EXISTS, DROP ... IF EXISTS) so re-running is harmless.
-- ============================================================================

-- ============================================================================
-- PART 1 — HELPER FUNCTIONS
-- ============================================================================

-- Generic updated_at trigger function used by the blog tables.
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- updated_at trigger function for homepage_content.
CREATE OR REPLACE FUNCTION public.update_homepage_content_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- PART 2 — BLOG CMS TABLES
-- ============================================================================

-- 2.1 blog_authors — Author profiles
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

-- 2.2 blog_categories — Taxonomy for blog posts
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

-- 2.3 blog_posts — Articles / posts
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

-- 2.4 blog_post_categories — Many-to-many join table
CREATE TABLE IF NOT EXISTS public.blog_post_categories (
  post_id     UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.blog_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, category_id)
);

-- ============================================================================
-- PART 3 — HOMEPAGE CONTENT TABLE
-- ============================================================================

-- 3.1 Core table (hero, stats, cta, features, offers, standards, commitments,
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

-- 3.2 Widen the CHECK constraint to the full set (handles pre-existing tables
--     created by the older migrations).
ALTER TABLE homepage_content
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content
  ADD CONSTRAINT homepage_content_section_type_check
  CHECK (section_type IN (
    'hero', 'stats', 'cta', 'features',
    'offers', 'standards', 'commitments',
    'ads', 'privacy', 'terms', 'returns'
  ));

-- 3.3 Indexes
CREATE INDEX IF NOT EXISTS idx_homepage_content_section ON homepage_content(section_type);
CREATE INDEX IF NOT EXISTS idx_homepage_content_active  ON homepage_content(is_active);
CREATE INDEX IF NOT EXISTS idx_homepage_content_order    ON homepage_content(display_order);

-- 3.4 updated_at trigger
DROP TRIGGER IF EXISTS homepage_content_updated_at ON homepage_content;
CREATE TRIGGER homepage_content_updated_at
  BEFORE UPDATE ON homepage_content
  FOR EACH ROW
  EXECUTE FUNCTION public.update_homepage_content_updated_at();

-- ============================================================================
-- PART 4 — HOMEPAGE CONTENT SEEDS
-- ============================================================================

-- 4.1 Default hero section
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

-- 4.2 Default stats section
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

-- 4.3 Seed Commitments (Why Choose Us) content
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

-- 4.4 Seed Standards & Quality Feature content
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

-- 4.5 Seed Modern CTA Section content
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

-- 4.6 Seed offerings / offers carousel (16:9 auto-sliding carousel)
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

-- 4.7 Seed default ads row (managed by the Ad Cards manager)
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

-- 4.8 Seed Privacy Policy content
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

-- 4.9 Seed Terms of Service content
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

-- 4.10 Seed Returns & Refund Policy content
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
-- PART 5 — ROW LEVEL SECURITY
-- ============================================================================

-- 5.1 blog tables
ALTER TABLE public.blog_authors         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_categories ENABLE ROW LEVEL SECURITY;

-- Public read: published posts only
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

-- Authenticated admin full access (blog)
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

-- 5.2 homepage_content
ALTER TABLE homepage_content ENABLE ROW LEVEL SECURITY;

-- Public read: active content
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
  USING (section_type = 'offers' OR section_type = 'ads');

-- Admins can manage content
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
-- PART 6 — GRANTS
-- ============================================================================

GRANT SELECT ON homepage_content TO anon, authenticated;
GRANT ALL ON homepage_content TO authenticated;

-- ============================================================================
-- PART 7 — SEEDS (BLOG)
-- ============================================================================

-- Default system admin author
INSERT INTO public.blog_authors (name, slug, bio)
VALUES (
  'Tech Accessories Nepal',
  'tech-accessories-nepal',
  'Official blog author for Tech Accessories Nepal.'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- PART 8 — COMMENTS
-- ============================================================================

COMMENT ON TABLE public.blog_posts IS 'Stores blog articles with JSONB block content, publishing state, and SEO metadata.';
COMMENT ON TABLE public.homepage_content IS 'Stores dynamic content for homepage sections including offers, ads, stats, commitments, legal policies, etc.';
COMMENT ON COLUMN public.homepage_content.section_type IS 'Type of homepage section (hero, stats, cta, features, offers, standards, commitments, ads, privacy, terms, returns)';
COMMENT ON COLUMN public.homepage_content.metadata IS 'Flexible JSON field for section-specific data (slides, ads, trust indicators, badges, stats, policy sections, etc.)';