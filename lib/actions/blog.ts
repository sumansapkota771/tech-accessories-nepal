"use server"

import { requireAdmin, getAuthUser } from "@/lib/auth"
import { createAuditLog } from "@/lib/audit"
import { createServerClient } from "@/lib/supabase/server"
import { createBlogPostSchema, updateBlogPostSchema, blogCategorySchema } from "@/lib/validation"
import type { BlogPostStatus } from "@/lib/types"

interface ActionResult {
  success: boolean
  error?: string
  postId?: string
  slug?: string
  categoryId?: string
}

// ============================================================
// Admin: Create blog post
// ============================================================
export async function createBlogPost(
  data: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const parsed = createBlogPostSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid input" }
  }

  const supabase = await createServerClient()

  const { category_ids, ...postData } = parsed.data

  const { data: newPost, error } = await supabase
    .from("blog_posts")
    .insert({
      title: postData.title,
      slug: postData.slug,
      content: postData.content || [],
      excerpt: postData.excerpt || null,
      cover_image: postData.cover_image || null,
      cover_alt: postData.cover_alt || null,
      author_id: postData.author_id || null,
      status: postData.status || "draft",
      published_at: postData.published_at || null,
      scheduled_at: postData.scheduled_at || null,
      meta_title: postData.meta_title || null,
      meta_description: postData.meta_description || null,
      focus_keyword: postData.focus_keyword || null,
    })
    .select("id, slug")
    .single()

  if (error) {
    if (error.code === "23505") {
      return { success: false, error: "A post with this slug already exists" }
    }
    return { success: false, error: "Failed to create blog post" }
  }

  if (category_ids && category_ids.length > 0) {
    const categoryInserts = category_ids.map((categoryId: string) => ({
      post_id: newPost.id,
      category_id: categoryId,
    }))
    await supabase.from("blog_post_categories").insert(categoryInserts)
  }

  await createAuditLog({
    action: "blog.post_created" as never,
    entityType: "blog_post" as never,
    entityId: newPost.id,
    newValue: { title: postData.title, slug: newPost.slug, status: postData.status },
  })

  return { success: true, postId: newPost.id, slug: newPost.slug }
}

// ============================================================
// Admin: Update blog post
// ============================================================
export async function updateBlogPost(
  postId: string,
  data: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const parsed = updateBlogPostSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid input" }
  }

  const supabase = await createServerClient()

  const { data: existingPost } = await supabase
    .from("blog_posts")
    .select("id, title, slug")
    .eq("id", postId)
    .single()

  if (!existingPost) {
    return { success: false, error: "Post not found" }
  }

  const { category_ids, ...updateData } = parsed.data

  // Only include defined fields in the update
  const cleanUpdate: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(updateData)) {
    if (value !== undefined) {
      cleanUpdate[key] = value
    }
  }

  if (Object.keys(cleanUpdate).length > 0) {
    const { error } = await supabase
      .from("blog_posts")
      .update(cleanUpdate)
      .eq("id", postId)

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "A post with this slug already exists" }
      }
      return { success: false, error: "Failed to update blog post" }
    }
  }

  if (category_ids !== undefined) {
    await supabase
      .from("blog_post_categories")
      .delete()
      .eq("post_id", postId)

    if (category_ids.length > 0) {
      const categoryInserts = category_ids.map((categoryId: string) => ({
        post_id: postId,
        category_id: categoryId,
      }))
      await supabase.from("blog_post_categories").insert(categoryInserts)
    }
  }

  await createAuditLog({
    action: "blog.post_updated" as never,
    entityType: "blog_post" as never,
    entityId: postId,
    oldValue: { title: existingPost.title, slug: existingPost.slug },
    newValue: cleanUpdate,
  })

  return { success: true }
}

// ============================================================
// Admin: Delete blog post (soft delete)
// ============================================================
export async function deleteBlogPost(postId: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existingPost } = await supabase
    .from("blog_posts")
    .select("id, title, status")
    .eq("id", postId)
    .single()

  if (!existingPost) {
    return { success: false, error: "Post not found" }
  }

  const { error } = await supabase
    .from("blog_posts")
    .update({ status: "archived" satisfies BlogPostStatus })
    .eq("id", postId)

  if (error) {
    return { success: false, error: "Failed to delete blog post" }
  }

  await createAuditLog({
    action: "blog.post_deleted" as never,
    entityType: "blog_post" as never,
    entityId: postId,
    oldValue: { status: existingPost.status },
    newValue: { status: "archived" },
    metadata: { title: existingPost.title },
  })

  return { success: true }
}

// ============================================================
// Admin: Publish blog post
// ============================================================
export async function publishBlogPost(postId: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existingPost } = await supabase
    .from("blog_posts")
    .select("id, status")
    .eq("id", postId)
    .single()

  if (!existingPost) {
    return { success: false, error: "Post not found" }
  }

  if (existingPost.status === "published") {
    return { success: false, error: "Post is already published" }
  }

  const { error } = await supabase
    .from("blog_posts")
    .update({
      status: "published" satisfies BlogPostStatus,
      published_at: new Date().toISOString(),
    })
    .eq("id", postId)

  if (error) {
    return { success: false, error: "Failed to publish blog post" }
  }

  await createAuditLog({
    action: "blog.post_published" as never,
    entityType: "blog_post" as never,
    entityId: postId,
    oldValue: { status: existingPost.status },
    newValue: { status: "published" },
  })

  return { success: true }
}

// ============================================================
// Admin: Schedule blog post
// ============================================================
export async function scheduleBlogPost(
  postId: string,
  scheduledAt: string,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const scheduledDate = new Date(scheduledAt)
  if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
    return { success: false, error: "Scheduled date must be in the future" }
  }

  const supabase = await createServerClient()

  const { data: existingPost } = await supabase
    .from("blog_posts")
    .select("id, status")
    .eq("id", postId)
    .single()

  if (!existingPost) {
    return { success: false, error: "Post not found" }
  }

  const { error } = await supabase
    .from("blog_posts")
    .update({
      status: "scheduled" satisfies BlogPostStatus,
      scheduled_at: scheduledDate.toISOString(),
    })
    .eq("id", postId)

  if (error) {
    return { success: false, error: "Failed to schedule blog post" }
  }

  await createAuditLog({
    action: "blog.post_scheduled" as never,
    entityType: "blog_post" as never,
    entityId: postId,
    oldValue: { status: existingPost.status },
    newValue: { status: "scheduled", scheduled_at: scheduledDate.toISOString() },
  })

  return { success: true }
}

// ============================================================
// Admin: Autosave blog post (quick draft save)
// ============================================================
export async function autosaveBlogPost(
  postId: string,
  data: { title?: string; content?: unknown },
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existingPost } = await supabase
    .from("blog_posts")
    .select("id")
    .eq("id", postId)
    .single()

  if (!existingPost) {
    return { success: false, error: "Post not found" }
  }

  const updateData: Record<string, unknown> = {}
  if (data.title !== undefined) updateData.title = data.title
  if (data.content !== undefined) updateData.content = data.content

  if (Object.keys(updateData).length === 0) {
    return { success: true }
  }

  const { error } = await supabase
    .from("blog_posts")
    .update(updateData)
    .eq("id", postId)

  if (error) {
    return { success: false, error: "Failed to autosave blog post" }
  }

  return { success: true }
}

// ============================================================
// Admin: Create blog category
// ============================================================
export async function createBlogCategory(
  data: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const parsed = blogCategorySchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid input" }
  }

  const supabase = await createServerClient()

  const { data: existing } = await supabase
    .from("blog_categories")
    .select("id")
    .eq("slug", parsed.data.slug)
    .single()

  if (existing) {
    return { success: false, error: "A category with this slug already exists" }
  }

  const { data: newCategory, error } = await supabase
    .from("blog_categories")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description || null,
      meta_title: parsed.data.meta_title || null,
      meta_description: parsed.data.meta_description || null,
      sort_order: parsed.data.sort_order ?? 0,
    })
    .select("id")
    .single()

  if (error) {
    return { success: false, error: "Failed to create blog category" }
  }

  await createAuditLog({
    action: "blog.category_created" as never,
    entityType: "blog_category" as never,
    entityId: newCategory.id,
    newValue: { name: parsed.data.name, slug: parsed.data.slug },
  })

  return { success: true, categoryId: newCategory.id }
}

// ============================================================
// Admin: Update blog category
// ============================================================
export async function updateBlogCategory(
  categoryId: string,
  data: Record<string, unknown>,
): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existingCategory } = await supabase
    .from("blog_categories")
    .select("id, name")
    .eq("id", categoryId)
    .single()

  if (!existingCategory) {
    return { success: false, error: "Category not found" }
  }

  const { error } = await supabase
    .from("blog_categories")
    .update(data)
    .eq("id", categoryId)

  if (error) {
    return { success: false, error: "Failed to update blog category" }
  }

  await createAuditLog({
    action: "blog.category_updated" as never,
    entityType: "blog_category" as never,
    entityId: categoryId,
    newValue: data,
  })

  return { success: true }
}

// ============================================================
// Admin: Delete blog category
// ============================================================
export async function deleteBlogCategory(categoryId: string): Promise<ActionResult> {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  const supabase = await createServerClient()

  const { data: existingCategory } = await supabase
    .from("blog_categories")
    .select("id, name")
    .eq("id", categoryId)
    .single()

  if (!existingCategory) {
    return { success: false, error: "Category not found" }
  }

  const { error } = await supabase
    .from("blog_categories")
    .delete()
    .eq("id", categoryId)

  if (error) {
    return { success: false, error: "Failed to delete blog category" }
  }

  await createAuditLog({
    action: "blog.category_deleted" as never,
    entityType: "blog_category" as never,
    entityId: categoryId,
    newValue: { name: existingCategory.name },
  })

  return { success: true }
}

// ============================================================
// Public: Increment blog post views
// ============================================================
export async function incrementBlogViews(postId: string): Promise<{ success: boolean }> {
  try {
    const supabase = await createServerClient()

    const { error } = await supabase.rpc("increment_blog_views", {
      p_post_id: postId,
    })

    if (error) {
      // Fallback: manual increment
      const { data: post } = await supabase
        .from("blog_posts")
        .select("view_count")
        .eq("id", postId)
        .single()

      if (post) {
        await supabase
          .from("blog_posts")
          .update({ view_count: post.view_count + 1 })
          .eq("id", postId)
      }
    }

    return { success: true }
  } catch {
    return { success: false }
  }
}

// ============================================================
// Public: Get blog post by slug
// ============================================================
export async function getBlogPostBySlug(slug: string) {
  try {
    const supabase = await createServerClient()

    const { data: post, error } = await supabase
      .from("blog_posts")
      .select(`
        *,
        author:blog_authors(*),
        categories:blog_post_categories(category:blog_categories(*))
      `)
      .eq("slug", slug)
      .eq("status", "published")
      .single()

    if (error || !post) {
      return { success: false, error: "Post not found" }
    }

    const categories = (post.categories as unknown as { category: Record<string, unknown> }[])
      ?.map((c) => c.category)
      .filter(Boolean) ?? []

    return {
      success: true,
      post: { ...post, categories },
    }
  } catch {
    return { success: false, error: "Failed to fetch blog post" }
  }
}

// ============================================================
// Public: Get blog posts with pagination and filters
// ============================================================
export async function getBlogPosts(options?: {
  page?: number
  limit?: number
  categorySlug?: string
}) {
  try {
    const supabase = await createServerClient()

    const page = options?.page ?? 1
    const limit = options?.limit ?? 12
    const offset = (page - 1) * limit

    let query = supabase
      .from("blog_posts")
      .select(`
        *,
        author:blog_authors(*),
        categories:blog_post_categories(category:blog_categories(*))
      `, { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: false })

    if (options?.categorySlug) {
      // Filter by category via join
      query = query.filter("blog_post_categories.category.blog_categories.slug", "eq", options.categorySlug)
    }

    query = query.range(offset, offset + limit - 1)

    const { data: posts, error, count } = await query

    if (error) {
      return { success: false, error: "Failed to fetch blog posts" }
    }

    const formattedPosts = (posts ?? []).map((post) => {
      const categories = (post.categories as unknown as { category: Record<string, unknown> }[])
        ?.map((c) => c.category)
        .filter(Boolean) ?? []
      return { ...post, categories }
    })

    return {
      success: true,
      posts: formattedPosts,
      total: count ?? 0,
      page,
      limit,
      totalPages: Math.ceil((count ?? 0) / limit),
    }
  } catch {
    return { success: false, error: "Failed to fetch blog posts" }
  }
}

// ============================================================
// Public: Get blog categories with post counts
// ============================================================
export async function getBlogCategories() {
  try {
    const supabase = await createServerClient()

    const { data: categories, error } = await supabase
      .from("blog_categories")
      .select("*")
      .order("sort_order", { ascending: true })

    if (error) {
      return { success: false, error: "Failed to fetch blog categories" }
    }

    const categoriesWithCounts = await Promise.all(
      (categories ?? []).map(async (category) => {
        const { count } = await supabase
          .from("blog_post_categories")
          .select("*", { count: "exact", head: true })
          .eq("category_id", category.id)

        return { ...category, post_count: count ?? 0 }
      }),
    )

    return { success: true, categories: categoriesWithCounts }
  } catch {
    return { success: false, error: "Failed to fetch blog categories" }
  }
}

// ============================================================
// Admin: Get blog post stats
// ============================================================
export async function getBlogPostStats() {
  try {
    await requireAdmin()
  } catch {
    return { success: false, error: "Unauthorized" }
  }

  try {
    const supabase = await createServerClient()

    const statuses: BlogPostStatus[] = ["draft", "in_review", "scheduled", "published", "archived"]

    const counts = await Promise.all(
      statuses.map(async (status) => {
        const { count } = await supabase
          .from("blog_posts")
          .select("*", { count: "exact", head: true })
          .eq("status", status)
        return { status, count: count ?? 0 }
      }),
    )

    const total = counts.reduce((sum, c) => sum + c.count, 0)

    return {
      success: true,
      stats: {
        total,
        byStatus: Object.fromEntries(counts.map((c) => [c.status, c.count])),
      },
    }
  } catch {
    return { success: false, error: "Failed to fetch blog stats" }
  }
}
