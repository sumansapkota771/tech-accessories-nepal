"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Image as ImageIcon,
  Minus,
  MessageSquare,
  AlertTriangle,
  Lightbulb,
  Package,
  Clock,
  CheckCircle,
  Save,
  Globe,
  Loader2,
} from "lucide-react"
import type { BlogPost, BlogBlock, BlogCategory, BlogPostStatus } from "@/lib/types"
import type { CreateBlogPostInput } from "@/lib/validation"

interface BlogEditorProps {
  post?: BlogPost
  categories: BlogCategory[]
  onSave: (data: CreateBlogPostInput) => Promise<void>
  onPublish: (postId: string) => Promise<void>
  onSchedule: (postId: string, date: string) => Promise<void>
  onAutosave: (postId: string, data: Partial<BlogPost>) => Promise<void>
}

const STATUS_CONFIG: Record<BlogPostStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-secondary text-secondary-foreground" },
  in_review: { label: "In Review", className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  scheduled: { label: "Scheduled", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  published: { label: "Published", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  archived: { label: "Archived", className: "bg-muted text-muted-foreground" },
}

const BLOCK_TYPES: { type: BlogBlock["type"]; label: string; icon: React.ElementType }[] = [
  { type: "paragraph", label: "Paragraph", icon: MessageSquare },
  { type: "heading", label: "Heading", icon: MessageSquare },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "quote", label: "Quote", icon: MessageSquare },
  { type: "callout", label: "Callout", icon: AlertTriangle },
  { type: "divider", label: "Divider", icon: Minus },
  { type: "product_embed", label: "Product Embed", icon: Package },
]

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function BlockEditor({
  block,
  index,
  total,
  onUpdate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  block: BlogBlock
  index: number
  total: number
  onUpdate: (data: Partial<BlogBlock>) => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
}) {
  return (
    <div className="group relative flex gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-muted-foreground/20">
      <div className="flex flex-col items-center gap-1 pt-1">
        <GripVertical className="size-4 text-muted-foreground/40" />
      </div>

      <div className="flex-1 space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">
            {block.type.replace("_", " ")}
          </Badge>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={onMoveUp}
              disabled={index === 0}
              aria-label="Move block up"
            >
              <ChevronUp className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={onMoveDown}
              disabled={index === total - 1}
              aria-label="Move block down"
            >
              <ChevronDown className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-destructive hover:text-destructive"
              onClick={onRemove}
              aria-label="Remove block"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>

        {block.type === "paragraph" && (
          <Textarea
            value={block.content ?? ""}
            onChange={(e) => onUpdate({ content: e.target.value })}
            placeholder="Write your paragraph content..."
            className="min-h-[80px]"
            aria-label="Paragraph content"
          />
        )}

        {block.type === "heading" && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Select
                value={String(block.level ?? 2)}
                onValueChange={(v) => onUpdate({ level: Number(v) as 2 | 3 })}
              >
                <SelectTrigger className="w-24" aria-label="Heading level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2">H2</SelectItem>
                  <SelectItem value="3">H3</SelectItem>
                </SelectContent>
              </Select>
              <Input
                value={block.content ?? ""}
                onChange={(e) => onUpdate({ content: e.target.value })}
                placeholder="Heading text"
                className="flex-1"
                aria-label="Heading text"
              />
            </div>
          </div>
        )}

        {block.type === "image" && (
          <div className="space-y-2">
            <Input
              value={block.src ?? ""}
              onChange={(e) => onUpdate({ src: e.target.value })}
              placeholder="Image URL"
              type="url"
              aria-label="Image URL"
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={block.alt ?? ""}
                onChange={(e) => onUpdate({ alt: e.target.value })}
                placeholder="Alt text"
                aria-label="Image alt text"
              />
              <Input
                value={block.caption ?? ""}
                onChange={(e) => onUpdate({ caption: e.target.value })}
                placeholder="Caption (optional)"
                aria-label="Image caption"
              />
            </div>
            {block.src && (
              <img
                src={block.src}
                alt={block.alt ?? ""}
                className="mt-2 max-h-48 rounded-md border object-contain"
              />
            )}
          </div>
        )}

        {block.type === "quote" && (
          <div className="relative">
            <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full bg-primary/30" />
            <Textarea
              value={block.content ?? ""}
              onChange={(e) => onUpdate({ content: e.target.value })}
              placeholder="Enter quote text..."
              className="min-h-[60px] pl-4"
              aria-label="Quote text"
            />
          </div>
        )}

        {block.type === "callout" && (
          <div className="space-y-2">
            <Select
              value={block.style ?? "info"}
              onValueChange={(v) => onUpdate({ style: v as "info" | "warning" | "tip" })}
            >
              <SelectTrigger className="w-32" aria-label="Callout style">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="tip">Tip</SelectItem>
              </SelectContent>
            </Select>
            <div
              className={cn(
                "rounded-md border p-3",
                block.style === "warning" && "border-yellow-300 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950/30",
                block.style === "tip" && "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30",
                (block.style === "info" || !block.style) && "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30"
              )}
            >
              <div className="flex items-center gap-2 mb-2 text-xs font-medium text-muted-foreground">
                {block.style === "warning" && <AlertTriangle className="size-3.5 text-yellow-600" />}
                {block.style === "tip" && <Lightbulb className="size-3.5 text-emerald-600" />}
                {(!block.style || block.style === "info") && <AlertTriangle className="size-3.5 text-blue-600" />}
                <span>{block.style === "warning" ? "Warning" : block.style === "tip" ? "Tip" : "Info"}</span>
              </div>
              <Textarea
                value={block.content ?? ""}
                onChange={(e) => onUpdate({ content: e.target.value })}
                placeholder="Callout content..."
                className="min-h-[60px] border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                aria-label="Callout content"
              />
            </div>
          </div>
        )}

        {block.type === "divider" && (
          <div className="py-2">
            <hr className="border-border" />
          </div>
        )}

        {block.type === "product_embed" && (
          <div className="space-y-2">
            <Input
              value={block.product_id ?? ""}
              onChange={(e) => onUpdate({ product_id: e.target.value })}
              placeholder="Product ID"
              aria-label="Product ID to embed"
            />
          </div>
        )}
      </div>
    </div>
  )
}

export function BlogEditor({
  post,
  categories,
  onSave,
  onPublish,
  onSchedule,
  onAutosave,
}: BlogEditorProps) {
  const [title, setTitle] = useState(post?.title ?? "")
  const [slug, setSlug] = useState(post?.slug ?? "")
  const [slugEdited, setSlugEdited] = useState(false)
  const [blocks, setBlocks] = useState<BlogBlock[]>(post?.content ?? [])
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "")
  const [coverImage, setCoverImage] = useState(post?.cover_image ?? "")
  const [coverAlt, setCoverAlt] = useState(post?.cover_alt ?? "")
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    post?.categories?.map((c) => c.id) ?? []
  )
  const [status, setStatus] = useState<BlogPostStatus>(post?.status ?? "draft")
  const [scheduledAt, setScheduledAt] = useState(post?.scheduled_at ?? "")
  const [saving, setSaving] = useState(false)
  const [autosaving, setAutosaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [showAddBlock, setShowAddBlock] = useState(false)

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!post?.id) return

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current)
    }

    autosaveTimerRef.current = setTimeout(() => {
      setAutosaving(true)
      onAutosave(post.id, { title, content: blocks }).then(() => {
        setAutosaving(false)
        setLastSaved(new Date())
      })
    }, 5000)

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    }
  }, [title, blocks, post?.id, onAutosave])

  const handleTitleChange = useCallback(
    (value: string) => {
      setTitle(value)
      if (!slugEdited) {
        setSlug(slugify(value))
      }
    },
    [slugEdited]
  )

  const addBlock = useCallback((type: BlogBlock["type"]) => {
    const newBlock: BlogBlock = { type }
    if (type === "heading") newBlock.level = 2
    if (type === "callout") newBlock.style = "info"
    setBlocks((prev) => [...prev, newBlock])
    setShowAddBlock(false)
  }, [])

  const updateBlock = useCallback((index: number, data: Partial<BlogBlock>) => {
    setBlocks((prev) =>
      prev.map((b, i) => (i === index ? { ...b, ...data } : b))
    )
  }, [])

  const removeBlock = useCallback((index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const moveBlock = useCallback((index: number, direction: -1 | 1) => {
    setBlocks((prev) => {
      const newIndex = index + direction
      if (newIndex < 0 || newIndex >= prev.length) return prev
      const next = [...prev]
      const temp = next[index]
      next[index] = next[newIndex]
      next[newIndex] = temp
      return next
    })
  }, [])

  const toggleCategory = useCallback((categoryId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    )
  }, [])

  const buildPostData = useCallback((): CreateBlogPostInput => {
    return {
      title,
      slug,
      content: blocks,
      excerpt: excerpt || undefined,
      cover_image: coverImage || undefined,
      cover_alt: coverAlt || undefined,
      status,
      category_ids: selectedCategoryIds,
      meta_title: post?.meta_title ?? undefined,
      meta_description: post?.meta_description ?? undefined,
      focus_keyword: post?.focus_keyword ?? undefined,
    }
  }, [title, slug, blocks, excerpt, coverImage, coverAlt, status, selectedCategoryIds, post])

  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      await onSave(buildPostData())
    } finally {
      setSaving(false)
    }
  }, [onSave, buildPostData])

  const handlePublish = useCallback(async () => {
    if (!post?.id) return
    setSaving(true)
    try {
      await onPublish(post.id)
    } finally {
      setSaving(false)
    }
  }, [post?.id, onPublish])

  const handleSchedule = useCallback(async () => {
    if (!post?.id || !scheduledAt) return
    setSaving(true)
    try {
      await onSchedule(post.id, scheduledAt)
    } finally {
      setSaving(false)
    }
  }, [post?.id, scheduledAt, onSchedule])

  const statusConfig = STATUS_CONFIG[status]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">
            {post ? "Edit Post" : "New Post"}
          </h2>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
              statusConfig.className
            )}
          >
            {statusConfig.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {autosaving && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Saving...
            </span>
          )}
          {!autosaving && lastSaved && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CheckCircle className="size-3" />
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Title & Slug</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label htmlFor="post-title" className="sr-only">Post title</label>
            <Input
              id="post-title"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Enter post title"
              className="text-lg font-medium"
            />
          </div>
          <div>
            <label htmlFor="post-slug" className="sr-only">Post slug</label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">/tech-articles/</span>
              <Input
                id="post-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value)
                  setSlugEdited(true)
                }}
                placeholder="post-url-slug"
                className="flex-1"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Cover Image</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label htmlFor="cover-url" className="sr-only">Cover image URL</label>
            <Input
              id="cover-url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://example.com/image.jpg"
              type="url"
            />
          </div>
          <div>
            <label htmlFor="cover-alt" className="sr-only">Cover image alt text</label>
            <Input
              id="cover-alt"
              value={coverAlt}
              onChange={(e) => setCoverAlt(e.target.value)}
              placeholder="Alt text for cover image"
            />
          </div>
          {coverImage && (
            <img
              src={coverImage}
              alt={coverAlt || ""}
              className="max-h-48 rounded-md border object-contain"
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Content Blocks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {blocks.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No content blocks yet. Add your first block below.
            </p>
          )}
          {blocks.map((block, index) => (
            <BlockEditor
              key={index}
              block={block}
              index={index}
              total={blocks.length}
              onUpdate={(data) => updateBlock(index, data)}
              onRemove={() => removeBlock(index)}
              onMoveUp={() => moveBlock(index, -1)}
              onMoveDown={() => moveBlock(index, 1)}
            />
          ))}

          <div className="relative">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setShowAddBlock(!showAddBlock)}
            >
              <Plus className="size-4" />
              Add Block
            </Button>
            {showAddBlock && (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-md border bg-popover p-1 shadow-md">
                {BLOCK_TYPES.map((bt) => (
                  <button
                    key={bt.type}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                    onClick={() => addBlock(bt.type)}
                  >
                    <bt.icon className="size-4 text-muted-foreground" />
                    {bt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Excerpt</CardTitle>
        </CardHeader>
        <CardContent>
          <label htmlFor="post-excerpt" className="sr-only">Post excerpt</label>
          <Textarea
            id="post-excerpt"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Brief summary of the post (used in listings and SEO)"
            className="min-h-[80px]"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Categories</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">No categories available.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {categories.map((category) => (
                <label
                  key={category.id}
                  className={cn(
                    "flex items-center gap-2 rounded-md border p-2.5 text-sm transition-colors cursor-pointer",
                    selectedCategoryIds.includes(category.id)
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  )}
                >
                  <Checkbox
                    checked={selectedCategoryIds.includes(category.id)}
                    onCheckedChange={() => toggleCategory(category.id)}
                  />
                  <span className="truncate">{category.name}</span>
                </label>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Publishing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="post-status" className="mb-1.5 block text-sm font-medium">Status</label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as BlogPostStatus)}
            >
              <SelectTrigger id="post-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="in_review">In Review</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {status === "scheduled" && (
            <div>
              <label htmlFor="schedule-date" className="mb-1.5 block text-sm font-medium">
                Schedule Date & Time
              </label>
              <Input
                id="schedule-date"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </div>
          )}

          {post?.published_at && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe className="size-4" />
              Published {new Date(post.published_at).toLocaleDateString()}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleSave}
              disabled={saving || !title.trim()}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Draft
            </Button>

            {post?.id && status !== "published" && (
              <Button
                type="button"
                onClick={handlePublish}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Globe className="size-4" />
                )}
                Publish Now
              </Button>
            )}

            {status === "scheduled" && post?.id && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleSchedule}
                disabled={saving || !scheduledAt}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Clock className="size-4" />
                )}
                Schedule
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
