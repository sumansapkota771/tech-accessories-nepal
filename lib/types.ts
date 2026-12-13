export type UserRole = "user" | "vendor" | "admin"
export type VendorStatus = "pending" | "under_review" | "approved" | "rejected" | "suspended" | "blocked" | "expired"
export type ApprovalStatus = "pending" | "approved" | "rejected"
export type OrderStatus = "pending" | "confirmed" | "processing" | "partially_shipped" | "shipped" | "partially_delivered" | "delivered" | "completed" | "cancelled" | "returned" | "refunded"
export type SuborderStatus = "pending" | "accepted" | "processing" | "ready_for_delivery" | "out_for_delivery" | "delivered" | "cancelled" | "returned" | "refunded"
export type PaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled" | "refunded" | "partially_refunded"
export type DeliveryMethod = "standard" | "express" | "self_pickup"
export type DocumentType = "pan" | "vat" | "business_registration" | "other"
export type DocumentStatus = "pending" | "approved" | "rejected"
export type VerificationStatus = "unverified" | "partial" | "verified"
export type PromotionType = "trial" | "campaign" | "custom"
export type PromotionStatus = "active" | "expired" | "cancelled"
export type FeeType = "commission" | "listing" | "shipping" | "promotion" | "other"
export type CommissionRuleType = "percentage" | "fixed" | "tiered"
export type PayoutStatus = "pending" | "approved" | "processing" | "completed" | "failed" | "cancelled"
export type FinancialTransactionType = "sale" | "commission" | "refund" | "payout" | "adjustment" | "reversal"
export type CategoryRequestStatus = "pending" | "approved" | "rejected"
export type ProductStatus = "draft" | "pending" | "qc_changes_requested" | "qc_rejected" | "approved" | "published" | "unpublished" | "suspended" | "deleted"
export type ProductCondition = "new" | "refurbished" | "used"
export type QCStatus = "pending" | "in_review" | "approved" | "rejected"
export type ReviewReportReason = "spam" | "inappropriate" | "fake" | "offensive" | "fraud" | "irrelevant" | "personal_info" | "other"
export type ReviewReportStatus = "pending" | "reviewed" | "resolved" | "dismissed"
export type ReviewSortOption = "newest" | "oldest" | "highest" | "lowest"
export type NotificationType = "info" | "order" | "product" | "review" | "payment" | "system"

export interface Profile {
  id: string
  email: string
  full_name: string | null
  phone: string | null
  address: string | null
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Vendor {
  id: string
  user_id: string
  store_name: string
  slug: string
  description: string | null
  logo_url: string | null
  banner_url: string | null
  phone: string | null
  address: string | null
  status: VendorStatus
  commission_rate: number
  is_deleted: boolean
  // Onboarding fields
  full_name: string | null
  location: string | null
  pan_number: string | null
  pan_file_url: string | null
  vat_number: string | null
  vat_file_url: string | null
  business_registration_number: string | null
  self_delivery_confirmed: boolean
  self_delivery_confirmed_at: string | null
  delivery_areas: string[] | null
  delivery_charge: number | null
  estimated_delivery_time: string | null
  free_delivery_threshold: number | null
  rejection_reason: string | null
  rejected_at: string | null
  under_review_at: string | null
  // Reputation fields (auto-calculated from real data)
  avg_rating: number
  review_count: number
  fulfillment_rate: number
  cancellation_rate: number
  reputation_score: number
  last_reputation_update: string | null
  created_at: string
  updated_at: string
}

export interface SellerDocument {
  id: string
  vendor_id: string
  document_type: DocumentType
  file_url: string
  original_filename: string | null
  file_size_bytes: number | null
  mime_type: string | null
  status: DocumentStatus
  rejection_reason: string | null
  verified_by: string | null
  verified_at: string | null
  created_at: string
  updated_at: string
}

export interface SellerVerification {
  id: string
  vendor_id: string
  pan_verified: boolean
  vat_verified: boolean
  business_verified: boolean
  overall_status: VerificationStatus
  verified_at: string | null
  created_at: string
  updated_at: string
}

export interface SellerPromotion {
  id: string
  vendor_id: string
  promotion_type: PromotionType
  commission_rate: number
  start_date: string
  end_date: string
  status: PromotionStatus
  description: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface SellerFee {
  id: string
  vendor_id: string
  fee_type: FeeType
  amount: number
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CommissionRule {
  id: string
  name: string
  rule_type: CommissionRuleType
  rate: number
  min_amount: number | null
  max_amount: number | null
  category_id: string | null
  is_default: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SellerWallet {
  id: string
  vendor_id: string
  balance: number
  total_earned: number
  total_withdrawn: number
  total_commission_paid: number
  created_at: string
  updated_at: string
}

export interface Payout {
  id: string
  vendor_id: string
  amount: number
  status: PayoutStatus
  payment_method: string | null
  payment_reference: string | null
  notes: string | null
  processed_by: string | null
  processed_at: string | null
  created_at: string
  updated_at: string
}

export interface FinancialLedgerEntry {
  id: string
  vendor_id: string
  order_id: string | null
  suborder_id: string | null
  type: FinancialTransactionType
  amount: number
  balance_after: number
  description: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface Category {
  id: string
  name: string
  slug: string | null
  description: string | null
  image_url: string | null
  is_active: boolean
  parent_id: string | null
  sort_order: number
  meta_title: string | null
  meta_description: string | null
  is_maker: boolean
  maker_group: string | null
  created_at: string
  updated_at: string
  children?: Category[]
}

export interface Brand {
  id: string
  name: string
  slug: string
  description: string | null
  logo_url: string | null
  meta_title: string | null
  meta_description: string | null
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
  product_count?: number
}

export type NavigationItemType =
  | "link"
  | "category"
  | "brand"
  | "category_menu"
  | "brand_menu"
  | "group"
  | "divider"

export interface NavigationItem {
  id: string
  menu_id: string
  parent_id: string | null
  label: string
  type: NavigationItemType
  category_id: string | null
  brand_id: string | null
  url: string | null
  badge: string | null
  opens_in_new_tab: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
  children?: NavigationItem[]
}

export interface NavigationMenu {
  id: string
  key: string
  name: string
  description: string | null
  is_active: boolean
  created_at: string
}

export interface SiteNavNode {
  id: string
  label: string
  type: NavigationItemType
  href: string | null
  badge: string | null
  opensInNewTab: boolean
  children: SiteNavNode[]
}

export type HomepageSectionType =
  | "hero"
  | "category_discovery"
  | "best_sellers"
  | "trending"
  | "popular_category"
  | "popular_brand"
  | "deals"
  | "new_arrivals"
  | "student_maker"
  | "articles"
  | "testimonials"
  | "trust"
  | "cta"

export interface HomepageSection {
  id: string
  section_key: string
  section_type: string
  title: string | null
  eyebrow: string | null
  description: string | null
  source: "auto" | "manual" | "hybrid"
  category_id: string | null
  brand_id: string | null
  product_ids: string[] | null
  excluded_product_ids: string[] | null
  product_count: number
  layout: string | null
  cta_text: string | null
  cta_url: string | null
  show_title: boolean
  is_active: boolean
  display_order: number
}

export interface PromoBarContent {
  is_active: boolean
  text: string
  url: string | null
}

export interface TrustStripItem {
  emoji: string
  label: string
  detail: string
}

export interface TrustStripContent {
  is_active: boolean
  items: TrustStripItem[]
}

export interface TestimonialBandContent {
  is_active: boolean
  eyebrow: string
  heading: string
  description: string | null
  show_link: boolean
  link_label: string
  link_url: string
}

export interface FooterLink {
  label: string
  href: string
}

export interface FooterColumn {
  title: string
  links: FooterLink[]
}

export interface FooterContact {
  phone: string
  phone_hours: string
  email: string
  address: string
}

export interface FooterContent {
  is_active: boolean
  brand_blurb: string
  contact: FooterContact
  columns: FooterColumn[]
  payment_methods: string[]
  bottom_note: string | null
}

export interface MakerProject {
  id: string
  title: string
  slug: string
  subtitle: string | null
  description: string | null
  hero_image: string | null
  difficulty: "Beginner" | "Intermediate" | "Advanced"
  steps: { heading: string; body: string }[] | null
  component_product_ids: string[] | null
  skill_tags: string[] | null
  meta_title: string | null
  meta_description: string | null
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface CategoryRequest {
  id: string
  vendor_id: string
  requested_name: string
  description: string | null
  parent_category_id: string | null
  status: CategoryRequestStatus
  rejection_reason: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_category_id: string | null
  created_at: string
  updated_at: string
  vendors?: Vendor
}

export interface ProductVariantOption {
  value: string
  available: boolean
  color_code?: string
  image_url?: string
}

export interface ProductVariant {
  name: string
  options: string[]
  price_adjustment?: number
  option_details?: ProductVariantOption[]
}

export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  original_price: number | null
  category_id: string | null
  vendor_id: string | null
  approval_status: ApprovalStatus
  image_url: string | null
  images: string[] | null
  stock_quantity: number
  is_featured: boolean
  is_active: boolean
  is_deleted: boolean
  specifications: Record<string, unknown> | null
  rejection_reason: string | null
  created_at: string
  updated_at: string
  // Enhanced fields
  brand: string | null
  sku: string | null
  condition: ProductCondition
  warranty: string | null
  video_url: string | null
  delivery_info: string | null
  low_stock_threshold: number
  variants: ProductVariant[] | null
  product_status: ProductStatus
  qc_notes: string | null
  // Relations
  categories?: Category
  vendors?: Vendor
  avg_rating?: number
  review_count?: number
}

export interface ProductQualityCheck {
  id: string
  product_id: string
  submitted_by: string
  status: QCStatus
  rejection_reason: string | null
  reviewer_id: string | null
  reviewer_notes: string | null
  reviewed_at: string | null
  submitted_at: string
  created_at: string
  updated_at: string
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  quantity: number
  variant_selections: Record<string, string> | null
  created_at: string
  updated_at: string
  products?: Product
}

export interface Order {
  id: string
  user_id: string
  total_amount: number
  subtotal: number
  shipping_cost: number
  tax_amount: number
  discount_amount: number
  promo_code?: string | null
  status: OrderStatus
  shipping_address: Record<string, unknown>
  payment_method: string | null
  payment_status: PaymentStatus
  delivery_method: string | null
  notes: string | null
  created_at: string
  updated_at: string
  profiles?: Profile
  suborders?: Suborder[]
  order_events?: OrderEvent[]
}

export interface Suborder {
  id: string
  order_id: string
  vendor_id: string
  status: SuborderStatus
  subtotal: number
  commission_rate: number
  commission_amount: number
  delivery_charge: number
  estimated_delivery_time: string | null
  delivery_area: string | null
  tracking_number: string | null
  discount_amount?: number
  delivered_at?: string | null
  created_at: string
  updated_at: string
  vendors?: Vendor
  order_items?: OrderItem[]
  order_events?: OrderEvent[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  vendor_id: string | null
  suborder_id: string | null
  quantity: number
  price: number
  variant_selections: Record<string, string> | null
  created_at: string
  products?: Product
}

export interface OrderEvent {
  id: string
  order_id: string
  suborder_id: string | null
  event_type: string
  old_status: string | null
  new_status: string | null
  actor_id: string | null
  notes: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface Review {
  id: string
  product_id: string
  user_id: string
  rating: number
  comment: string | null
  images: string[] | null
  is_flagged: boolean
  is_hidden: boolean
  edited_at: string | null
  created_at: string
  updated_at: string
  profiles?: Profile
  review_replies?: ReviewReply[]
  products?: Product
}

export interface ReviewReply {
  id: string
  review_id: string
  vendor_id: string
  user_id: string
  content: string
  created_at: string
  updated_at: string
}

export interface ReviewReport {
  id: string
  review_id: string
  reported_by: string
  reason: ReviewReportReason
  description: string | null
  status: ReviewReportStatus
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: NotificationType
  link: string | null
  is_read: boolean
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface AuditLog {
  id: string
  actor_id: string | null
  actor_email: string | null
  actor_role: string | null
  action: string
  entity_type: string
  entity_id: string | null
  old_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  metadata: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

export interface ReviewStats {
  avg_rating: number
  review_count: number
  rating_distribution: Record<number, number>
}

export interface AdminReviewItem {
  id: string
  product_id: string
  product_name: string
  user_id: string
  user_name: string | null
  user_email: string | null
  vendor_id: string
  vendor_name: string
  rating: number
  comment: string | null
  images: string[] | null
  is_flagged: boolean
  is_hidden: boolean
  has_reply: boolean
  report_count: number
  created_at: string
}

export interface Wishlist {
  id: string
  user_id: string
  product_id: string
  created_at: string
  products?: Product
}

export type BlogPostStatus = "draft" | "in_review" | "scheduled" | "published" | "archived"

export interface BlogAuthor {
  id: string
  user_id: string | null
  name: string
  slug: string
  bio: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface BlogCategory {
  id: string
  name: string
  slug: string
  description: string | null
  meta_title: string | null
  meta_description: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface BlogPost {
  id: string
  title: string
  slug: string
  content: BlogBlock[]
  excerpt: string | null
  cover_image: string | null
  cover_alt: string | null
  author_id: string | null
  status: BlogPostStatus
  published_at: string | null
  scheduled_at: string | null
  meta_title: string | null
  meta_description: string | null
  focus_keyword: string | null
  reading_time: number
  view_count: number
  featured: boolean
  canonical_url: string | null
  og_image: string | null
  tags: string[] | null
  related_products: string[] | null
  related_categories: string[] | null
  created_at: string
  updated_at: string
  author?: BlogAuthor
  categories?: BlogCategory[]
}

export interface BlogBlock {
  type: "paragraph" | "heading" | "image" | "quote" | "callout" | "divider" | "product_embed"
  content?: string
  level?: 2 | 3
  src?: string
  alt?: string
  caption?: string
  product_id?: string
  style?: "info" | "warning" | "tip"
}

export interface QuoteGroup {
  vendor_id: string | null
  store_name: string
  subtotal: number
  shipping: number
  estimated_delivery_time: string | null
}

export interface Quote {
  groups: QuoteGroup[]
  subtotal: number
  shipping: number
  discount: number
  tax: number
  total: number
  promo_error: string | null
  promo_code: string | null
}

export interface ReturnRequest {
  id: string
  order_id: string
  suborder_id: string | null
  user_id: string | null
  kind: "return" | "cancellation"
  reason: string
  details: string | null
  status: "pending" | "approved" | "rejected" | "refunded"
  refund_amount: number
  refund_reference: string | null
  admin_notes: string | null
  created_at: string
}

export interface Address {
  id: string
  user_id: string
  label: string
  full_name: string
  phone: string
  address: string
  city: string
  postal_code: string | null
  is_default: boolean
}

export interface PromoCode {
  id: string
  code: string
  discount_type: "percentage" | "fixed"
  discount_value: number
  min_order_amount: number | null
  max_uses: number | null
  used_count: number
  vendor_id: string | null
  expires_at: string | null
  is_active: boolean
  created_at: string
}
