"use server"

import { requireAdmin } from "@/lib/auth"
import { createAuditLog } from "@/lib/audit"
import { createServerClient } from "@/lib/supabase/server"
import { type HomepageSectionType, HOMEPAGE_SECTION_TYPES } from "@/lib/site-content"

interface ActionResult {
  success: boolean
  error?: string
  id?: string
}

// ============================================================
// Navigation
// ============================================================

export async function createNavigationItem(
  menuKey: string,
  data: {
    label: string
    type: string
    url?: string
    category_id?: string
    brand_id?: string
    parent_id?: string
    badge?: string
    opens_in_new_tab?: boolean
    sort_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: menu } = await supabase.from("navigation_menus").select("id").eq("key", menuKey).maybeSingle()
  if (!menu) return { success: false, error: "Navigation menu not found" }

  const { data: item, error } = await supabase
    .from("navigation_items")
    .insert({
      menu_id: menu.id,
      label: data.label,
      type: data.type,
      url: data.url || null,
      category_id: data.category_id || null,
      brand_id: data.brand_id || null,
      parent_id: data.parent_id || null,
      badge: data.badge || null,
      opens_in_new_tab: data.opens_in_new_tab ?? false,
      sort_order: data.sort_order ?? 0,
      is_active: true,
    })
    .select("id, label")
    .single()

  if (error) return { success: false, error: "Failed to create navigation item" }

  await createAuditLog({
    action: "content.nav_item_created" as never,
    entityType: "navigation_item" as never,
    entityId: item.id,
    newValue: { label: data.label, type: data.type, menuKey },
  })

  return { success: true, id: item.id }
}

export async function updateNavigationItem(
  itemId: string,
  data: {
    label?: string
    url?: string | null
    badge?: string | null
    opens_in_new_tab?: boolean
    is_active?: boolean
    sort_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) clean[key] = value
  }
  if (Object.keys(clean).length === 0) return { success: true }

  const { error } = await supabase.from("navigation_items").update(clean).eq("id", itemId)
  if (error) return { success: false, error: "Failed to update navigation item" }

  await createAuditLog({
    action: "content.nav_item_updated" as never,
    entityType: "navigation_item" as never,
    entityId: itemId,
    newValue: clean,
  })

  return { success: true }
}

export async function deleteNavigationItem(itemId: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { error } = await supabase.from("navigation_items").delete().eq("id", itemId)
  if (error) return { success: false, error: "Failed to delete navigation item" }

  await createAuditLog({
    action: "content.nav_item_deleted" as never,
    entityType: "navigation_item" as never,
    entityId: itemId,
  })

  return { success: true }
}

// ============================================================
// Homepage sections
// ============================================================

export async function updateHomepageSection(
  sectionKey: string,
  data: {
    title?: string | null
    eyebrow?: string | null
    description?: string | null
    source?: string
    category_id?: string | null
    brand_id?: string | null
    product_ids?: string[]
    product_count?: number
    layout?: string
    cta_text?: string | null
    cta_url?: string | null
    show_title?: boolean
    is_active?: boolean
    display_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      clean[key] =
        Array.isArray(value) && value.every((v) => typeof v === "string") ? JSON.stringify(value) : value
    }
  }

  const { error } = await supabase
    .from("homepage_sections")
    .update(clean)
    .eq("section_key", sectionKey)

  if (error) return { success: false, error: "Failed to update homepage section" }

  await createAuditLog({
    action: "content.homepage_section_updated" as never,
    entityType: "homepage_section" as never,
    entityId: sectionKey,
    newValue: clean,
  })

  return { success: true }
}

export async function reorderHomepageSections(orderedSectionKeys: string[]): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  for (const [index, sectionKey] of orderedSectionKeys.entries()) {
    const { error } = await supabase
      .from("homepage_sections")
      .update({ display_order: index })
      .eq("section_key", sectionKey)
    if (error) return { success: false, error: "Failed to reorder homepage sections" }
  }

  return { success: true }
}

export async function createHomepageSection(
  sectionType: HomepageSectionType,
  data?: {
    title?: string | null
    eyebrow?: string | null
    description?: string | null
    is_active?: boolean
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  if (!HOMEPAGE_SECTION_TYPES.includes(sectionType)) {
    return { success: false, error: "Unsupported section type" }
  }

  const supabase = await createServerClient()

  const { data: maxRow } = await supabase
    .from("homepage_sections")
    .select("display_order")
    .order("display_order", { ascending: false })
    .limit(1)

  const nextOrder = (maxRow?.[0]?.display_order ?? -1) + 1

  const { data: section, error } = await supabase
    .from("homepage_sections")
    .insert({
      section_key: `${sectionType}-${Date.now().toString(36)}`,
      section_type: sectionType,
      title: data?.title ?? null,
      eyebrow: data?.eyebrow ?? null,
      description: data?.description ?? null,
      is_active: data?.is_active ?? true,
      display_order: nextOrder,
    })
    .select("*")
    .single()

  if (error) return { success: false, error: "Failed to create homepage section" }

  await createAuditLog({
    action: "content.homepage_section_created" as never,
    entityType: "homepage_section" as never,
    entityId: section.section_key,
    newValue: section,
  })

  return { success: true, id: section.section_key }
}

export async function duplicateHomepageSection(sectionKey: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: source, error: fetchError } = await supabase
    .from("homepage_sections")
    .select("*")
    .eq("section_key", sectionKey)
    .single()

  if (fetchError || !source) return { success: false, error: "Section not found" }

  const { data: maxRow } = await supabase
    .from("homepage_sections")
    .select("display_order")
    .order("display_order", { ascending: false })
    .limit(1)

  const nextOrder = (maxRow?.[0]?.display_order ?? -1) + 1

  const { data: copy, error } = await supabase
    .from("homepage_sections")
    .insert({
      section_key: `${source.section_type}-${Date.now().toString(36)}`,
      section_type: source.section_type,
      title: source.title,
      eyebrow: source.eyebrow,
      description: source.description,
      source: source.source,
      category_id: source.category_id,
      brand_id: source.brand_id,
      product_ids: source.product_ids,
      excluded_product_ids: source.excluded_product_ids,
      product_count: source.product_count,
      layout: source.layout,
      cta_text: source.cta_text,
      cta_url: source.cta_url,
      show_title: source.show_title,
      is_active: source.is_active,
      display_order: nextOrder,
    })
    .select("*")
    .single()

  if (error) return { success: false, error: "Failed to duplicate homepage section" }

  await createAuditLog({
    action: "content.homepage_section_created" as never,
    entityType: "homepage_section" as never,
    entityId: copy.section_key,
    metadata: { duplicatedFrom: sectionKey },
  })

  return { success: true, id: copy.section_key }
}

export async function deleteHomepageSection(sectionKey: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existing } = await supabase
    .from("homepage_sections")
    .select("section_type")
    .eq("section_key", sectionKey)
    .single()

  if (!existing) return { success: false, error: "Section not found" }

  const { error } = await supabase.from("homepage_sections").delete().eq("section_key", sectionKey)

  if (error) return { success: false, error: "Failed to delete homepage section" }

  await createAuditLog({
    action: "content.homepage_section_deleted" as never,
    entityType: "homepage_section" as never,
    entityId: sectionKey,
    metadata: { sectionType: existing.section_type },
  })

  return { success: true }
}

// ============================================================
// Brands
// ============================================================

export async function createBrand(
  data: {
    name: string
    slug: string
    description?: string
    logo_url?: string
    meta_title?: string
    meta_description?: string
    sort_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) {
    return { success: false, error: "Slug must be lowercase letters, numbers and hyphens" }
  }

  const supabase = await createServerClient()

  const { data: brand, error } = await supabase
    .from("brands")
    .insert({
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      logo_url: data.logo_url || null,
      meta_title: data.meta_title || null,
      meta_description: data.meta_description || null,
      sort_order: data.sort_order ?? 0,
      is_active: true,
    })
    .select("id, name")
    .single()

  if (error) {
    if (error.code === "23505") return { success: false, error: "A brand with this slug already exists" }
    return { success: false, error: "Failed to create brand" }
  }

  await createAuditLog({
    action: "content.brand_created" as never,
    entityType: "brand" as never,
    entityId: brand.id,
    newValue: { name: data.name, slug: data.slug },
  })

  return { success: true, id: brand.id }
}

export async function updateBrand(
  brandId: string,
  data: {
    name?: string
    slug?: string
    description?: string | null
    logo_url?: string | null
    meta_title?: string | null
    meta_description?: string | null
    is_active?: boolean
    sort_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) clean[key] = value
  }
  if (Object.keys(clean).length === 0) return { success: true }

  const { error } = await supabase.from("brands").update(clean).eq("id", brandId)
  if (error) {
    if (error.code === "23505") return { success: false, error: "A brand with this slug already exists" }
    return { success: false, error: "Failed to update brand" }
  }

  await createAuditLog({
    action: "content.brand_updated" as never,
    entityType: "brand" as never,
    entityId: brandId,
    newValue: clean,
  })

  return { success: true }
}

// ============================================================
// Maker projects
// ============================================================

export async function createMakerProject(
  data: {
    title: string
    slug: string
    subtitle?: string
    description?: string
    hero_image?: string
    difficulty: string
    steps?: unknown[]
    component_product_ids?: string[]
    skill_tags?: string[]
    meta_title?: string
    meta_description?: string
    sort_order?: number
  },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) {
    return { success: false, error: "Slug must be lowercase letters, numbers and hyphens" }
  }

  const supabase = await createServerClient()

  const { data: project, error } = await supabase
    .from("maker_projects")
    .insert({
      title: data.title,
      slug: data.slug,
      subtitle: data.subtitle || null,
      description: data.description || null,
      hero_image: data.hero_image || null,
      difficulty: data.difficulty,
      steps: data.steps ?? [],
      component_product_ids: data.component_product_ids ?? [],
      skill_tags: data.skill_tags ?? [],
      meta_title: data.meta_title || null,
      meta_description: data.meta_description || null,
      sort_order: data.sort_order ?? 0,
      is_active: true,
    })
    .select("id, title")
    .single()

  if (error) {
    if (error.code === "23505") return { success: false, error: "A project with this slug already exists" }
    return { success: false, error: "Failed to create maker project" }
  }

  await createAuditLog({
    action: "content.maker_project_created" as never,
    entityType: "maker_project" as never,
    entityId: project.id,
    newValue: { title: data.title, slug: data.slug },
  })

  return { success: true, id: project.id }
}

export async function updateMakerProject(
  projectId: string,
  data: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  // Whitelist of updatable columns — arbitrary/malicious fields are dropped.
  const ALLOWED_COLUMNS = [
    "title",
    "subtitle",
    "description",
    "hero_image",
    "difficulty",
    "steps",
    "component_product_ids",
    "skill_tags",
    "meta_title",
    "meta_description",
    "is_active",
    "sort_order",
  ] as const
  const clean: Record<string, unknown> = {}
  for (const key of ALLOWED_COLUMNS) {
    if (data[key] !== undefined) clean[key] = data[key]
  }
  if (Object.keys(clean).length === 0) return { success: true }

  const { error } = await supabase.from("maker_projects").update(clean).eq("id", projectId)
  if (error) return { success: false, error: "Failed to update maker project" }

  await createAuditLog({
    action: "content.maker_project_updated" as never,
    entityType: "maker_project" as never,
    entityId: projectId,
    newValue: clean,
  })

  return { success: true }
}

export async function deleteMakerProject(projectId: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { error } = await supabase.from("maker_projects").delete().eq("id", projectId)
  if (error) return { success: false, error: "Failed to delete maker project" }

  await createAuditLog({
    action: "content.maker_project_deleted" as never,
    entityType: "maker_project" as never,
    entityId: projectId,
  })

  return { success: true }
}

// ============================================================
// Admin list getters
// ============================================================

export async function getAdminNavigation() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data: menus } = await supabase
    .from("navigation_menus")
    .select("id, key, name, description, is_active")
    .order("created_at", { ascending: true })

  const { data: items } = await supabase
    .from("navigation_items")
    .select("id, menu_id, parent_id, label, type, category_id, brand_id, url, badge, opens_in_new_tab, is_active, sort_order")
    .order("sort_order", { ascending: true })

  return { success: true, menus: menus ?? [], items: items ?? [] }
}

export async function getAdminHomepageSections() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data } = await supabase
    .from("homepage_sections")
    .select("*")
    .order("display_order", { ascending: true })

  return { success: true, sections: data ?? [] }
}

export async function getAdminBrands() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data } = await supabase.from("brands").select("*").order("sort_order", { ascending: true })

  return { success: true, brands: data ?? [] }
}

export async function getAdminMakerProjects() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data } = await supabase
    .from("maker_projects")
    .select("*")
    .order("sort_order", { ascending: true })

  return { success: true, projects: data ?? [] }
}

export async function getAdminProductOptions() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data } = await supabase
    .from("products")
    .select("id, name")
    .eq("is_active", true)
    .eq("is_deleted", false)
    .order("name", { ascending: true })

  return { success: true, products: data ?? [] }
}

export async function getAdminCategoryOptions() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const { data } = await supabase.from("categories").select("id, name").eq("is_active", true).order("name", { ascending: true })

  return { success: true, categories: data ?? [] }
}