"use client"

import { useState, useCallback } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Tag,
  Hash,
} from "lucide-react"
import {
  createBlogCategory,
  updateBlogCategory,
  deleteBlogCategory,
} from "@/lib/actions/blog"
import type { BlogCategory } from "@/lib/types"

interface BlogCategoryManagerProps {
  categories: BlogCategory[]
  onRefresh: () => void
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

interface CategoryFormData {
  name: string
  slug: string
  description: string
  metaTitle: string
  metaDescription: string
  sortOrder: number
}

const EMPTY_FORM: CategoryFormData = {
  name: "",
  slug: "",
  description: "",
  metaTitle: "",
  metaDescription: "",
  sortOrder: 0,
}

export function BlogCategoryManager({ categories, onRefresh }: BlogCategoryManagerProps) {
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<CategoryFormData>(EMPTY_FORM)
  const [slugEdited, setSlugEdited] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const handleNameChange = useCallback(
    (name: string) => {
      setForm((prev) => ({
        ...prev,
        name,
        slug: slugEdited ? prev.slug : slugify(name),
      }))
    },
    [slugEdited]
  )

  const handleSlugChange = useCallback((slug: string) => {
    setSlugEdited(true)
    setForm((prev) => ({ ...prev, slug }))
  }, [])

  const openCreateForm = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setSlugEdited(false)
    setError("")
    setFormOpen(true)
  }

  const openEditForm = (category: BlogCategory) => {
    setEditingId(category.id)
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      metaTitle: category.meta_title ?? "",
      metaDescription: category.meta_description ?? "",
      sortOrder: category.sort_order,
    })
    setSlugEdited(true)
    setError("")
    setFormOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError("Name is required")
      return
    }
    if (!form.slug.trim()) {
      setError("Slug is required")
      return
    }

    setSaving(true)
    setError("")

    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || undefined,
        meta_title: form.metaTitle.trim() || undefined,
        meta_description: form.metaDescription.trim() || undefined,
        sort_order: form.sortOrder,
      }

      let result
      if (editingId) {
        result = await updateBlogCategory(editingId, payload)
      } else {
        result = await createBlogCategory(payload)
      }

      if (!result.success) {
        setError(result.error ?? "Something went wrong")
        return
      }

      setFormOpen(false)
      onRefresh()
    } catch {
      setError("An unexpected error occurred")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingId) return
    setDeleting(true)
    try {
      const result = await deleteBlogCategory(deletingId)
      if (result.success) {
        setDeleteDialogOpen(false)
        setDeletingId(null)
        onRefresh()
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Blog Categories</h2>
        <Button size="sm" onClick={openCreateForm}>
          <Plus className="size-4" />
          Add Category
        </Button>
      </div>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Tag className="mb-3 size-8 text-muted-foreground/40" />
            <p className="text-sm font-medium">No categories yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create your first category to organize blog posts.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {categories.map((category) => (
            <div
              key={category.id}
              className="group flex items-center justify-between rounded-lg border bg-card px-4 py-3 transition-colors hover:border-muted-foreground/20"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Tag className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{category.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    /{category.slug}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {categories.indexOf(category)} posts
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => openEditForm(category)}
                  aria-label={`Edit ${category.name}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-destructive hover:text-destructive"
                  onClick={() => {
                    setDeletingId(category.id)
                    setDeleteDialogOpen(true)
                  }}
                  aria-label={`Delete ${category.name}`}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Category" : "New Category"}</DialogTitle>
            <DialogDescription>
              {editingId
                ? "Update the category details below."
                : "Create a new blog category to organize posts."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label htmlFor="cat-name" className="mb-1.5 block text-sm font-medium">
                Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Category name"
              />
            </div>
            <div>
              <label htmlFor="cat-slug" className="mb-1.5 block text-sm font-medium">
                Slug <span className="text-destructive">*</span>
              </label>
              <div className="flex items-center gap-2">
                <Hash className="size-4 text-muted-foreground" />
                <Input
                  id="cat-slug"
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="category-slug"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cat-desc" className="mb-1.5 block text-sm font-medium">
                Description
              </label>
              <Textarea
                id="cat-desc"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description of this category"
                className="min-h-[60px]"
              />
            </div>
            <div>
              <label htmlFor="cat-meta-title" className="mb-1.5 block text-sm font-medium">
                Meta Title
              </label>
              <Input
                id="cat-meta-title"
                value={form.metaTitle}
                onChange={(e) => setForm((prev) => ({ ...prev, metaTitle: e.target.value }))}
                placeholder="SEO title"
                maxLength={70}
              />
            </div>
            <div>
              <label htmlFor="cat-meta-desc" className="mb-1.5 block text-sm font-medium">
                Meta Description
              </label>
              <Input
                id="cat-meta-desc"
                value={form.metaDescription}
                onChange={(e) => setForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                placeholder="SEO description"
                maxLength={160}
              />
            </div>
            <div>
              <label htmlFor="cat-sort" className="mb-1.5 block text-sm font-medium">
                Sort Order
              </label>
              <Input
                id="cat-sort"
                type="number"
                value={form.sortOrder}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))
                }
                min={0}
                className="w-24"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || !form.name.trim()}
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {editingId ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this category? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setDeletingId(null)
              }}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
