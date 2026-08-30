# 🎨 Hero Section Content Management - Complete Guide

## ✨ Overview

You can now change the **hero section image, text, CTAs, and all content** directly from your admin panel without touching code!

---

## 🚀 Quick Start

### **Access Admin Panel**

1. **Login as Admin:**
   ```
   http://localhost:3001/admin
   ```

2. **Navigate to Content Management:**
   ```
   Admin Dashboard → Content (left sidebar)
   ```
   OR directly:
   ```
   http://localhost:3001/admin/content
   ```

3. **Select "Hero Section" Tab**

---

## 📋 What You Can Edit

### **1. Content Tab** 📝
- **Main Heading** - Large hero title (split by period for gradient effect)
- **Badge Text** - Small badge above title
- **Description** - Body text below title

### **2. Images Tab** 🖼️
- **Primary Hero Image** - Main image (800x800px recommended)
- **Secondary Image** - Optional additional image
- Upload directly from your computer
- Supports: JPG, PNG, WebP

### **3. Call to Actions Tab** 🔗
- **Primary Button**
  - Button text (e.g., "Shop All Products")
  - Button URL (e.g., "/products")
- **Secondary Button**
  - Button text (e.g., "Browse Categories")
  - Button URL (e.g., "/categories")

### **4. Floating Badges Tab** 🏷️
Add/edit floating product cards:
- Emoji (⚡, 🎧, etc.)
- Title (e.g., "Fast Charging")
- Subtitle (e.g., "65W GaN")

Can add multiple badges - they'll animate up and down!

### **5. Trust Indicators Tab** ✅
Add/edit trust badges at bottom of hero:
- Icon name (shield, zap, credit-card, etc.)
- Text (e.g., "Authentic Products")

Uses Lucide icons - see: https://lucide.dev

---

## 🖼️ How to Change Hero Image

### **Step-by-Step:**

1. **Go to Admin Panel:**
   ```
   http://localhost:3001/admin/content
   ```

2. **Click "Images" Tab**

3. **Upload New Image:**
   - Click on the image upload area
   - Select image from your computer
   - Wait for upload to complete
   - Image will appear below

4. **Preview:**
   - Image shows immediately in the form
   - Click "Preview" button (top right) to see on homepage

5. **Save:**
   - Click "Save Changes" button (top right)
   - Refresh homepage to see changes

### **Image Recommendations:**
- **Size:** 800x800px (square)
- **Format:** JPG or PNG
- **File Size:** Under 2MB for fast loading
- **Content:** High-quality product photos, tech accessories, lifestyle shots

---

## 🎯 Database Schema

Your content is stored in the `homepage_content` table:

```sql
Table: homepage_content
├── id (UUID)
├── section_type (hero, stats, cta, features)
├── title (Hero heading)
├── subtitle (Unused for hero)
├── description (Hero body text)
├── primary_image_url (Main image URL)
├── secondary_image_url (Optional)
├── badge_text (Small badge text)
├── cta_primary_text (Primary button text)
├── cta_primary_url (Primary button link)
├── cta_secondary_text (Secondary button text)
├── cta_secondary_url (Secondary button link)
├── metadata (JSON - badges, trust indicators, stats)
├── is_active (Boolean - show/hide section)
├── created_at
└── updated_at
```

---

## 🔧 Technical Details

### **Files Created:**

**Migration:**
```
supabase/migrations/20260828_homepage_content.sql
```
Creates database table and default content.

**Admin Component:**
```
components/admin/hero-content-manager.tsx
```
The content editor interface.

**Admin Page:**
```
app/admin/content/page.tsx
```
Admin panel page with tabs.

**Hero Components:**
```
components/sections/enhanced-hero-section-server.tsx
components/sections/enhanced-hero-client.tsx
```
Server component fetches data, client component renders.

---

## 📱 How It Works

### **Data Flow:**

```
1. Admin edits content in admin panel
   ↓
2. Saves to homepage_content table (Supabase)
   ↓
3. Homepage fetches latest content on load
   ↓
4. Displays updated hero section
```

### **Server-Side Rendering:**

The hero section uses **Next.js Server Components** to fetch data:

```typescript
// Server component fetches data
export async function EnhancedHeroSection() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("homepage_content")
    .select("*")
    .eq("section_type", "hero")
    .single()
  
  return <EnhancedHeroClient content={data} />
}
```

### **Fallback System:**

If database is unavailable, shows default content:
- Default title: "Premium Tech. Zero Hassle."
- Default image: Unsplash placeholder
- Default CTAs: Shop / Browse

---

## 🎨 Customization Tips

### **Gradient Text Effect:**

The title automatically splits on period (`.`) for gradient effect:

```
"Premium Tech. Zero Hassle."
         ↓
"Premium Tech." (normal)
"Zero Hassle." (gradient: purple → green)
```

**To add gradient:**
- Add a period in your title
- Text after period gets gradient

### **Floating Badges:**

Add product highlights that float on the image:
- First badge: Top-right, floats up
- Second badge: Bottom-left, floats down
- More badges: Stack alternately

**Example badges:**
- ⚡ Fast Charging - 65W GaN
- 🎧 Premium Audio - ANC Earbuds
- 📱 iPhone 15 - New Arrival
- 🔋 Power Bank - 20,000mAh

### **Trust Indicators:**

Available icons (Lucide):
- `shield` - Security/authenticity
- `zap` - Speed/fast
- `credit-card` - Payment
- `truck` - Delivery
- `award` - Quality
- `check-circle` - Verified
- `star` - Rating

---

## 🚀 Running the Migration

### **Step 1: Apply Migration**

If you're using Supabase locally:
```bash
supabase db push
```

If you're using Supabase cloud:
1. Go to Supabase Dashboard
2. SQL Editor
3. Paste contents of `20260828_homepage_content.sql`
4. Run query

### **Step 2: Verify Table**

Check table was created:
```sql
SELECT * FROM homepage_content WHERE section_type = 'hero';
```

You should see one row with default hero content.

### **Step 3: Test Admin Panel**

1. Login as admin
2. Visit `/admin/content`
3. Should see hero editor with default values

---

## 🎯 Usage Examples

### **Example 1: Seasonal Campaign**

**Winter Sale Hero:**
- Title: "Winter Sale. Up to 50% Off."
- Image: Snowy tech accessories photo
- Badge: "Limited Time Offer"
- Primary CTA: "Shop Sale"

### **Example 2: New Product Launch**

**iPhone 15 Launch:**
- Title: "iPhone 15 Cases. Now Available."
- Image: iPhone 15 with cases
- Badge: "Just Arrived"
- Floating badge: 📱 iPhone 15 - New Cases
- Primary CTA: "Shop iPhone Accessories"

### **Example 3: Festival Promotion**

**Dashain Special:**
- Title: "Happy Dashain. Special Offers Inside."
- Image: Festival-themed tech setup
- Badge: "Festival Special 2026"
- Trust indicators: Free Delivery, COD Available, Gift Wrapping

---

## 📊 Admin Panel Features

### **Tabs Overview:**

| Tab | What You Edit |
|-----|---------------|
| **Content** | Title, badge, description |
| **Images** | Upload/change hero images |
| **CTA** | Button text and links |
| **Badges** | Floating product highlights |
| **Trust** | Trust indicators/badges |

### **Buttons:**

- **Preview** (top right) - Opens homepage in new tab
- **Save Changes** (top right) - Saves all edits
- **Add Badge/Indicator** - Add new items
- **Trash icon** - Delete items

---

## 🔄 Rollback / Reset

### **Restore Default Content:**

Run this SQL in Supabase:

```sql
UPDATE homepage_content 
SET 
  title = 'Premium Tech. Zero Hassle.',
  description = 'From fast chargers to studio-quality audio — all verified, all authentic, delivered to your door across Nepal.',
  primary_image_url = 'https://images.unsplash.com/photo-1625948515291-69613efd103f?w=800&h=800&fit=crop'
WHERE section_type = 'hero';
```

---

## 🐛 Troubleshooting

### **Changes Not Showing?**

1. **Clear Next.js cache:**
   ```bash
   rm -rf .next
   pnpm dev
   ```

2. **Hard refresh browser:**
   - Windows: `Ctrl + Shift + R`
   - Mac: `Cmd + Shift + R`

3. **Check is_active:**
   ```sql
   SELECT is_active FROM homepage_content 
   WHERE section_type = 'hero';
   ```
   Should be `true`.

### **Can't Upload Images?**

1. **Check Supabase storage:**
   - Storage bucket `public` must exist
   - Check RLS policies allow uploads

2. **File size too large:**
   - Maximum 2MB recommended
   - Compress images before upload

3. **Wrong format:**
   - Use JPG, PNG, or WebP
   - Avoid HEIC, TIFF, BMP

### **Admin Panel Not Loading?**

1. **Check user role:**
   ```sql
   SELECT role FROM profiles WHERE id = 'your-user-id';
   ```
   Must be `'admin'`.

2. **Not logged in:**
   - Login at `/auth/login`
   - Must be authenticated

### **Database Connection Error?**

1. **Check Supabase credentials:**
   - `.env.local` has correct URL and key
   - Supabase project is running

2. **Migration not applied:**
   - Run migration SQL manually
   - Check table exists

---

## 🎨 Design Recommendations

### **Image Guidelines:**

**Do's:**
- High-resolution (at least 800x800px)
- Good lighting
- Clear subject
- Professional photos
- Brand colors

**Don'ts:**
- Blurry or pixelated
- Too dark/too bright
- Cluttered background
- Low quality
- Stock photos that look fake

### **Text Guidelines:**

**Title:**
- Keep it short (2-6 words)
- Use power words (Premium, Fast, Quality)
- Add period for gradient effect
- Make it punchy

**Description:**
- 1-2 sentences max
- Clear value proposition
- Avoid jargon
- Focus on benefits

**Badge:**
- 3-7 words
- Social proof works well
- Numbers grab attention

---

## 🚀 Next Steps

### **Phase 1: Complete** ✅
- Hero section management
- Image uploads
- Content editing
- Database structure

### **Phase 2: Expand** (Future)
- Statistics section editor
- CTA section editor
- Features section editor
- Categories management
- Testimonials editor

### **Phase 3: Advanced** (Future)
- A/B testing different versions
- Schedule content changes
- Multi-language support
- Analytics integration

---

## 📚 Additional Resources

**Lucide Icons:**
https://lucide.dev

**Image Compression:**
- TinyPNG: https://tinypng.com
- Squoosh: https://squoosh.app

**Unsplash (Free Images):**
https://unsplash.com/s/photos/tech-accessories

**Design Inspiration:**
- Apple: https://apple.com
- Stripe: https://stripe.com
- Vercel: https://vercel.com

---

## ✅ Summary

**What You Can Do Now:**
- ✅ Change hero image from admin panel
- ✅ Edit all hero text content
- ✅ Modify CTAs and links
- ✅ Add/remove floating badges
- ✅ Customize trust indicators
- ✅ Preview before saving
- ✅ No code required!

**Access:**
```
http://localhost:3001/admin/content
```

**Support:**
- Check this guide
- Review code comments
- Test in development first
- Backup before major changes

---

**Your hero section is now fully manageable!** 🎉

No more code changes needed - just login to admin panel and edit! ✨
