"use client"

import { useState, useMemo, useCallback } from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Search,
  Plus,
  Trash2,
  Pencil,
  Eye,
  Calendar,
  Tag,
  Loader2,
  ChevronRight,
} from "lucide-react"
import { deleteBlogPost } from "@/lib/actions/blog"
import type { BlogPost, BlogPostStatus } from "@/lib/types"

interface BlogListProps {
  initialPosts: BlogPost[]
  onEditPost: (post: BlogPost) => void
  onNewPost: () => void
}

const STATUS_CONFIG: Record<BlogPostStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-secondary text-secondary-foreground" },
  in_review: { label: "In Review", className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
  scheduled: { label: "Scheduled", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" },
  published: { label: "Published", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400" },
  archived: { label: "Archived", className: "bg-muted text-muted-foreground" },
}

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In Review" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
]

export function BlogList({ initialPosts, onEditPost, onNewPost }: BlogListProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [deleteDialogPost, setDeleteDialogPost] = useState<BlogPost | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filteredPosts = useMemo(() => {
    return initialPosts.filter((post) => {
      const matchesSearch =
        !searchQuery ||
        post.title.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesStatus =
        statusFilter === "all" || post.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [initialPosts, searchQuery, statusFilter])

  const handleDelete = useCallback(async () => {
    if (!deleteDialogPost) return
    setDeleting(true)
    try {
      const result = await deleteBlogPost(deleteDialogPost.id)
      if (result.success) {
        setDeleteDialogPost(null)
      }
    } finally {
      setDeleting(false)
    }
  }, [deleteDialogPost])

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "—"
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">Blog Posts</h2>
        <Button size="sm" onClick={onNewPost}>
          <Plus className="size-4" />
          New Post
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts by title..."
            className="pl-9"
            aria-label="Search posts"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((sf) => (
              <SelectItem key={sf.value} value={sf.value}>
                {sf.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredPosts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Tag className="mb-3 size-8 text-muted-foreground/40" />
            <p className="text-sm font-medium">
              {initialPosts.length === 0
                ? "No blog posts yet"
                : "No posts match your filters"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {initialPosts.length === 0
                ? "Create your first post to get started."
                : "Try adjusting your search or filter."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredPosts.map((post) => {
            const statusCfg = STATUS_CONFIG[post.status]
            return (
              <div
                key={post.id}
                className="group flex items-center gap-4 rounded-lg border bg-card px-4 py-3 transition-colors hover:border-muted-foreground/20"
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  onClick={() => onEditPost(post)}
                  aria-label={`Edit ${post.title}`}
                >
                  {post.cover_image && (
                    <span className="relative hidden size-10 shrink-0 overflow-hidden rounded-md bg-muted sm:block">
                      <Image src={post.cover_image} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{post.title}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3" />
                        {formatDate(post.published_at || post.created_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="size-3" />
                        {post.view_count.toLocaleString()} views
                      </span>
                      {post.categories && post.categories.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Tag className="size-3" />
                          {post.categories.map((c) => c.name).join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <span
                  className={cn(
                    "hidden shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline-flex",
                    statusCfg.className
                  )}
                >
                  {statusCfg.label}
                </span>

                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => onEditPost(post)}
                    aria-label={`Edit ${post.title}`}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive hover:text-destructive"
                    onClick={() => setDeleteDialogPost(post)}
                    aria-label={`Delete ${post.title}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog
        open={!!deleteDialogPost}
        onOpenChange={(open) => {
          if (!open) setDeleteDialogPost(null)
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Post</DialogTitle>
            <DialogDescription>
              Are you sure you want to archive &ldquo;{deleteDialogPost?.title}&rdquo;? The
              post will be moved to archived status.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogPost(null)}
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
