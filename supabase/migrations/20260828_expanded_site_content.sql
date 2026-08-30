-- Migration: Expanded Site Content Management
-- Created: 2026-08-28
-- Description: Expand homepage_content to handle all site content sections and legal policies

-- Alter CHECK constraint on section_type to support new sections
ALTER TABLE IF EXISTS homepage_content 
  DROP CONSTRAINT IF EXISTS homepage_content_section_type_check;

ALTER TABLE homepage_content 
  ADD CONSTRAINT homepage_content_section_type_check 
  CHECK (section_type IN ('hero', 'stats', 'cta', 'features', 'commitments', 'standards', 'privacy', 'terms', 'returns'));

-- 1. Seed Commitments (Why Choose Us) Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  badge_text,
  metadata,
  is_active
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

-- 2. Seed Standards & Quality Feature Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  primary_image_url,
  badge_text,
  cta_primary_text,
  cta_primary_url,
  metadata,
  is_active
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
      jsonb_build_object(
        'icon', 'shield',
        'title', '100% Authentic',
        'description', 'Only genuine products from verified distributors'
      ),
      jsonb_build_object(
        'icon', 'truck',
        'title', 'Fast Delivery',
        'description', 'Nationwide delivery with real-time tracking'
      ),
      jsonb_build_object(
        'icon', 'award',
        'title', 'Warranty Included',
        'description', 'Manufacturer warranty on all products'
      )
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- 3. Seed Modern CTA Section Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  badge_text,
  cta_primary_text,
  cta_primary_url,
  cta_secondary_text,
  cta_secondary_url,
  metadata,
  is_active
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

-- 4. Seed Privacy Policy Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  metadata,
  is_active
) VALUES (
  'privacy',
  'Privacy Policy',
  'How we protect and manage your personal data at Tech Accessories Nepal',
  'We respect your privacy and are committed to safeguarding your personal data in accordance with Nepal laws and modern digital security best practices.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object(
        'heading', '1. Information We Collect',
        'content', 'We collect information you provide directly to us when you create an account, make a purchase, apply as a vendor, or communicate with our support team. This includes your name, email address, phone number, shipping and delivery address, and payment confirmation details.'
      ),
      jsonb_build_object(
        'heading', '2. How We Use Your Information',
        'content', 'Your personal data is used exclusively to fulfill orders, process payments via eSewa, Khalti, or Cash on Delivery, coordinate express shipping across Nepal, provide order status updates, prevent fraudulent transactions, and improve customer support.'
      ),
      jsonb_build_object(
        'heading', '3. Data Security and Sharing',
        'content', 'We do not sell, rent, or trade your personal information. We only share necessary delivery details with our verified logistics partners to ensure prompt package dispatch to your address. All payment processing is securely encrypted.'
      ),
      jsonb_build_object(
        'heading', '4. Your Rights and Preferences',
        'content', 'You have the right to access, update, or request deletion of your personal account data at any time through your account settings or by contacting our Kathmandu support team at support@techaccessoriesnepal.com.'
      )
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- 5. Seed Terms of Service Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  metadata,
  is_active
) VALUES (
  'terms',
  'Terms of Service',
  'Terms governing the use of Tech Accessories Nepal platform and services',
  'By accessing or purchasing from Tech Accessories Nepal, you agree to comply with these terms, conditions, and store policies.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object(
        'heading', '1. Platform Use & Account Registration',
        'content', 'You must provide accurate, current, and complete information during registration. You are responsible for safeguarding your login credentials and for all activities that occur under your account.'
      ),
      jsonb_build_object(
        'heading', '2. Product Sourcing & Genuine Warranty',
        'content', 'All items listed on Tech Accessories Nepal are sourced from authorized distributors and verified sellers. Each product is backed by its respective manufacturer warranty and serial verification.'
      ),
      jsonb_build_object(
        'heading', '3. Orders, Pricing & Payments',
        'content', 'Prices are listed in Nepalese Rupees (NPR) and include applicable taxes unless specified otherwise. We accept Cash on Delivery (COD), eSewa, Khalti, and direct bank transfers. We reserve the right to verify or cancel orders in cases of pricing discrepancies or suspected fraud.'
      ),
      jsonb_build_object(
        'heading', '4. Shipping & Delivery Timeline',
        'content', 'Kathmandu Valley orders are dispatched same-day or next-day. Nationwide deliveries across all 77 districts typically arrive within 2–5 business days depending on geography.'
      ),
      jsonb_build_object(
        'heading', '5. Vendor Obligations',
        'content', 'Approved vendors must maintain authentic inventory, honor platform warranty and return terms, and adhere to strict quality control guidelines.'
      )
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;

-- 6. Seed Returns & Refund Policy Content
INSERT INTO homepage_content (
  section_type,
  title,
  subtitle,
  description,
  metadata,
  is_active
) VALUES (
  'returns',
  'Returns & Refund Policy',
  'Simple, transparent 7-day inspection and return guidelines',
  'Our return and exchange process is engineered for peace of mind. We stand behind the authenticity and quality of every product we ship.',
  jsonb_build_object(
    'last_updated', '2026-08-28',
    'sections', jsonb_build_array(
      jsonb_build_object(
        'heading', '1. 7-Day Return Window',
        'content', 'You have 7 full calendar days from the date of delivery to inspect your accessory and initiate a return or exchange request.'
      ),
      jsonb_build_object(
        'heading', '2. Return Eligibility Criteria',
        'content', 'Items must be returned in original condition with intact packaging, all included cables, accessories, manuals, and warranty cards. Products exhibiting physical damage, liquid ingress, or intentional tampering are ineligible.'
      ),
      jsonb_build_object(
        'heading', '3. Defective or Incorrect Items',
        'content', 'If an item arrives defective or does not match your order specifications, we will provide a complimentary courier pickup and immediate replacement dispatch or full refund.'
      ),
      jsonb_build_object(
        'heading', '4. Refund Processing Timeline',
        'content', 'Once the returned product is inspected and verified at our Kathmandu facility, refunds are processed within 24–48 hours directly to your eSewa, Khalti wallet, or bank account.'
      ),
      jsonb_build_object(
        'heading', '5. How to Initiate a Return',
        'content', 'Navigate to My Orders > Order Details in your account dashboard, click "Request Return / Support", or reach out directly to support@techaccessoriesnepal.com or +977-1-4567890.'
      )
    )
  ),
  true
) ON CONFLICT (section_type) DO NOTHING;
