---
name: Vibrant Tech Core
colors:
  surface: '#f9f9fc'
  surface-dim: '#dadadc'
  surface-bright: '#f9f9fc'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f6'
  surface-container: '#eeeef0'
  surface-container-high: '#e8e8ea'
  surface-container-highest: '#e2e2e5'
  on-surface: '#1a1c1e'
  on-surface-variant: '#51424e'
  inverse-surface: '#2f3133'
  inverse-on-surface: '#f0f0f3'
  outline: '#84727f'
  outline-variant: '#d6c1cf'
  surface-tint: '#993295'
  primary: '#6d006c'
  on-primary: '#ffffff'
  primary-container: '#8a2387'
  on-primary-container: '#ffa8f3'
  inverse-primary: '#ffabf3'
  secondary: '#00629e'
  on-secondary: '#ffffff'
  secondary-container: '#71b9fd'
  on-secondary-container: '#004876'
  tertiary: '#363f00'
  on-tertiary: '#ffffff'
  tertiary-container: '#4c5700'
  on-tertiary-container: '#bfcd6e'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffd7f5'
  primary-fixed-dim: '#ffabf3'
  on-primary-fixed: '#380038'
  on-primary-fixed-variant: '#7d137b'
  secondary-fixed: '#cfe5ff'
  secondary-fixed-dim: '#9acbff'
  on-secondary-fixed: '#001d34'
  on-secondary-fixed-variant: '#004a78'
  tertiary-fixed: '#dceb89'
  tertiary-fixed-dim: '#c0ce70'
  on-tertiary-fixed: '#191e00'
  on-tertiary-fixed-variant: '#424b00'
  background: '#f9f9fc'
  on-background: '#1a1c1e'
  surface-variant: '#e2e2e5'
typography:
  display-lg:
    fontFamily: Hanken Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  container-margin: 20px
  gutter: 16px
---

## Brand & Style

This design system is built for a tech-forward e-commerce experience. It balances high-energy brand colors with a clean, professional "Corporate Modern" aesthetic. The goal is to evoke a sense of reliability and innovation, specifically catering to tech enthusiasts looking for premium accessories. 

The visual language emphasizes clarity and efficiency, utilizing a light interface to maintain a high-contrast, accessible environment for mobile shopping. Subtle geometric influences from the logo are translated into the UI through purposeful spacing and a structured layout.

## Colors

The palette is derived directly from the brand logo. The primary purple is used for high-impact actions and brand-heavy elements, while the secondary blue provides a professional counterbalance for secondary actions and informational highlights.

- **Primary (Purple):** Used for main CTA buttons and active states to maintain brand recognition.
- **Secondary (Blue):** Used for secondary CTAs, category labels, and navigational accents.
- **Neutral:** A deep navy-toned charcoal is used for typography to ensure maximum legibility and a premium feel compared to pure black.
- **Surface:** Subtle light greys differentiate content blocks and card backgrounds from the main page background.

## Typography

The system uses **Hanken Grotesk** for headlines and labels to provide a sharp, contemporary tech-forward character. **Inter** is utilized for body text to ensure high readability and a neutral, functional tone for product descriptions and technical specifications.

For mobile-first optimization, large headlines scale down to prevent excessive line breaks. Labels use a slight letter-spacing increase and semi-bold weights to maintain hierarchy in compact mobile layouts.

## Layout & Spacing

This design system employs a **fluid grid** model optimized for mobile devices. 
- **Mobile:** 4-column grid with 20px outside margins and 16px gutters.
- **Desktop:** 12-column grid with a maximum content width of 1200px.

Spacing follows a strict 4pt / 8pt rhythm to maintain visual consistency. Elements are grouped using tighter internal spacing (8px-12px) and separated by larger logical breaks (24px-32px).

## Elevation & Depth

To maintain a clean and professional aesthetic, depth is achieved primarily through **tonal layers** and **low-contrast outlines** rather than heavy shadows.

- **Level 0 (Base):** Pure white background.
- **Level 1 (Cards):** Light grey surface (`#F8F9FA`) with a subtle 1px border (`#E9ECEF`).
- **Level 2 (Overlays):** Used for modals and floating buttons. These utilize an ambient, highly-diffused shadow (10% opacity, 12px blur) with a slight blue tint to stay cohesive with the secondary brand color.

## Shapes

The design system uses a **Rounded** (Level 2) shape language. This softens the tech-heavy theme, making the product feel more approachable and modern.

- **Standard Buttons & Inputs:** 0.5rem (8px) radius.
- **Cards & Containers:** 1rem (16px) radius to create clear visual separation between product blocks.
- **Search Bars & Chips:** Fully pill-shaped to denote interactivity.

## Components

### Buttons
- **Primary:** Solid Purple (`#8A2387`) with white text. Used for main actions like "Add to Cart."
- **Secondary:** Solid Blue (`#1D74B4`) with white text. Used for "View Details" or "Buy Now."
- **Tertiary:** Outlined or ghost style using the Secondary Blue for filtering and auxiliary actions.

### Input Fields
Inputs use a white background with a 1px border. On focus, the border transitions to Primary Purple with a 2px stroke to provide clear visual feedback.

### Chips & Tags
Used for product categories and status (e.g., "In Stock"). These utilize low-opacity versions of the primary/secondary colors with high-contrast text for accessibility.

### Cards
Product cards feature a 16px corner radius, a subtle border, and ample whitespace. Product titles use `headline-md` and prices use `headline-md` in Primary Purple to draw the user's eye.

### Lists
Lists use 16px vertical padding with light horizontal dividers to ensure touch targets are easily accessible on mobile devices.