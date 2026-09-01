"use server"

import { requireAdmin } from "@/lib/auth"
import { createAuditLog } from "@/lib/audit"
import { createServerClient } from "@/lib/supabase/server"
import { type SiteContentType, SITE_CONTENT_TYPES } from "@/lib/site-content"

interface ActionResult {
  success: boolean
  error?: string
  id?: string
}

export interface SiteContentPayload {
  title?: string | null
  subtitle?: string | null
  description?: string | null
  badge_text?: string | null
  cta_text?: string | null
  cta_url?: string | null
  metadata?: Record<string, unknown> | null
  is_active?: boolean
  display_order?: number
}

export interface SiteContentRow {
  id: string
  section_type: string
  title: string | null
  subtitle: string | null
  description: string | null
  badge_text: string | null
  cta_text: string | null
  cta_url: string | null
  metadata: Record<string, unknown> | null
  is_active: boolean
  display_order: number
}

// ============================================================
// Component-level storefront content (homepage_content rows)
// ============================================================

export async function getSiteContent(): Promise<{ success: boolean; error?: string; rows: SiteContentRow[] }> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized", rows: [] }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("homepage_content")
    .select("*")
    .in("section_type", [...SITE_CONTENT_TYPES])
    .order("section_type", { ascending: true })

  if (error) return { success: false, error: "Failed to load site content", rows: [] }

  return {
    success: true,
    rows: (data ?? []).map((row) => ({
      id: row.id,
      section_type: row.section_type,
      title: row.title,
      subtitle: row.subtitle,
      description: row.description,
      badge_text: row.badge_text,
      cta_text: row.cta_text,
      cta_url: row.cta_url,
      metadata: row.metadata ?? null,
      is_active: row.is_active ?? true,
      display_order: row.display_order ?? 0,
    })),
  }
}

export async function updateSiteContent(
  sectionType: SiteContentType,
  payload: SiteContentPayload,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) clean[key] = value
  }
  clean.updated_at = new Date().toISOString()

  const { error } = await supabase
    .from("homepage_content")
    .upsert({ section_type: sectionType, ...clean }, { onConflict: "section_type" })

  if (error) return { success: false, error: "Failed to update site content" }

  await createAuditLog({
    action: "content.homepage_section_updated" as never,
    entityType: "profile" as never,
    entityId: sectionType,
    newValue: clean,
  })

  return { success: true }
}