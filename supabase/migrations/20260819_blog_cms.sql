-- ============================================================================
-- Blog CMS Migration
-- Creates tables, indexes, RLS policies, and utilities for the blog system.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Helper: auto-update updated_at on row modification
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. blog_authors — Author profiles for blog posts
-- ---------------------------------------------------------------------------

CREATE TABLE public.blog_authors (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  bio        TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TRIGGER set_blog_authors_updated_at
  BEFORE UPDATE ON public.blog_authors
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_blog_authors_slug ON public.blog_authors (slug);

-- ---------------------------------------------------------------------------
-- 3. blog_categories — Taxonomy for blog posts
-- ---------------------------------------------------------------------------

CREATE TABLE public.blog_categories (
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

CREATE TRIGGER set_blog_categories_updated_at
  BEFORE UPDATE ON public.blog_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_blog_categories_slug ON public.blog_categories (slug);

-- ---------------------------------------------------------------------------
-- 4. blog_posts — Articles / posts
-- ---------------------------------------------------------------------------

CREATE TABLE public.blog_posts (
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

CREATE TRIGGER set_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_blog_posts_slug        ON public.blog_posts (slug);
CREATE INDEX idx_blog_posts_status      ON public.blog_posts (status);
CREATE INDEX idx_blog_posts_published_at ON public.blog_posts (published_at);
CREATE INDEX idx_blog_posts_author_id   ON public.blog_posts (author_id);

-- ---------------------------------------------------------------------------
-- 5. blog_post_categories — Many-to-many join table
-- ---------------------------------------------------------------------------

CREATE TABLE public.blog_post_categories (
  post_id     UUID REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.blog_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, category_id)
);

-- ---------------------------------------------------------------------------
-- 6. Row-Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.blog_authors          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_categories  ENABLE ROW LEVEL SECURITY;

-- Public read access for published posts, all categories, and all authors

CREATE POLICY "Public can read published blog posts"
  ON public.blog_posts
  FOR SELECT
  USING (status = 'published');

CREATE POLICY "Public can read all blog categories"
  ON public.blog_categories
  FOR SELECT
  USING (true);

CREATE POLICY "Public can read all blog authors"
  ON public.blog_authors
  FOR SELECT
  USING (true);

CREATE POLICY "Public can read blog post categories"
  ON public.blog_post_categories
  FOR SELECT
  USING (true);

-- Authenticated admin full access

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

-- ---------------------------------------------------------------------------
-- 7. Seed: default system admin author
-- ---------------------------------------------------------------------------

INSERT INTO public.blog_authors (name, slug, bio)
VALUES (
  'Tech Accessories Nepal',
  'tech-accessories-nepal',
  'Official blog author for Tech Accessories Nepal.'
)
ON CONFLICT (slug) DO NOTHING;
