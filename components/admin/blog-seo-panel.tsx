"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, CheckCircle, ExternalLink, Globe } from "lucide-react"
import { analyzeSeo, type SeoScore } from "@/lib/seo/score-analyzer"

interface BlogSeoPanelProps {
  title: string
  metaDescription: string
  slug: string
  content: string
  focusKeyword: string
  headings: string[]
  images: { hasAlt: boolean }[]
  onTitleChange?: (value: string) => void
  onMetaDescriptionChange?: (value: string) => void
  onFocusKeywordChange?: (value: string) => void
  onSlugChange?: (value: string) => void
  coverImage?: string
}

const STATUS_STYLES: Record<SeoScore["status"], string> = {
  poor: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  needs_work: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  fair: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  good: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  excellent: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
}

const STATUS_LABELS: Record<SeoScore["status"], string> = {
  poor: "Poor",
  needs_work: "Needs Work",
  fair: "Fair",
  good: "Good",
  excellent: "Excellent",
}

const PROGRESS_COLORS: Record<SeoScore["status"], string> = {
  poor: "bg-red-500",
  needs_work: "bg-orange-500",
  fair: "bg-yellow-500",
  good: "bg-green-500",
  excellent: "bg-emerald-500",
}

const CATEGORY_LABELS: Record<string, string> = {
  technical: "Technical",
  content: "Content",
  keywords: "Keywords",
  readability: "Readability",
  links: "Links",
  media: "Media",
  metadata: "Metadata",
}

function ProgressBar({ score, max }: { score: number; max: number }) {
  const pct = max > 0 ? Math.round((score / max) * 100) : 0
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          pct >= 75 ? "bg-green-500" : pct >= 50 ? "bg-yellow-500" : pct >= 25 ? "bg-orange-500" : "bg-red-500"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function BlogSeoPanel({
  title,
  metaDescription,
  slug,
  content,
  focusKeyword,
  headings,
  images,
  onTitleChange,
  onMetaDescriptionChange,
  onFocusKeywordChange,
  onSlugChange,
  coverImage,
}: BlogSeoPanelProps) {
  const score = useMemo<SeoScore>(() => {
    return analyzeSeo({
      title,
      metaDescription,
      slug,
      content,
      focusKeyword,
      headings,
      images,
      coverImage,
    })
  }, [title, metaDescription, slug, content, focusKeyword, headings, images, coverImage])

  const allIssues = useMemo(() => {
    const issues: { category: string; message: string }[] = []
    for (const [key, val] of Object.entries(score.breakdown)) {
      for (const issue of val.issues) {
        issues.push({ category: CATEGORY_LABELS[key] ?? key, message: issue })
      }
    }
    return issues
  }, [score.breakdown])

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold">SEO Analysis</h2>
        <Badge className={cn("text-xs", STATUS_STYLES[score.status])}>
          {score.total}% — {STATUS_LABELS[score.status]}
        </Badge>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Score Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(score.breakdown).map(([key, val]) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{CATEGORY_LABELS[key] ?? key}</span>
                <span className="font-medium tabular-nums">
                  {val.score}/{val.max}
                </span>
              </div>
              <ProgressBar score={val.score} max={val.max} />
            </div>
          ))}
        </CardContent>
      </Card>

      {allIssues.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Issues & Suggestions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {allIssues.map((issue, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <AlertTriangle className="size-4 shrink-0 text-orange-500 mt-0.5" />
                  <div>
                    <span className="font-medium">{issue.category}: </span>
                    <span className="text-muted-foreground">{issue.message}</span>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Meta Fields</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="seo-title" className="mb-1.5 block text-sm font-medium">Meta Title</label>
            <Input
              id="seo-title"
              value={title}
              onChange={(e) => onTitleChange?.(e.target.value)}
              placeholder="Page title for search engines"
              maxLength={70}
            />
            <p className={cn("mt-1 text-xs", title.length > 70 ? "text-destructive" : "text-muted-foreground")}>
              {title.length}/70 characters
            </p>
          </div>
          <div>
            <label htmlFor="seo-description" className="mb-1.5 block text-sm font-medium">Meta Description</label>
            <Input
              id="seo-description"
              value={metaDescription}
              onChange={(e) => onMetaDescriptionChange?.(e.target.value)}
              placeholder="Brief description for search results"
              maxLength={160}
            />
            <p className={cn("mt-1 text-xs", metaDescription.length > 160 ? "text-destructive" : "text-muted-foreground")}>
              {metaDescription.length}/160 characters
            </p>
          </div>
          <div>
            <label htmlFor="seo-slug" className="mb-1.5 block text-sm font-medium">URL Slug</label>
            <Input
              id="seo-slug"
              value={slug}
              onChange={(e) => onSlugChange?.(e.target.value)}
              placeholder="post-url-slug"
            />
          </div>
          <div>
            <label htmlFor="seo-keyword" className="mb-1.5 block text-sm font-medium">Focus Keyword</label>
            <Input
              id="seo-keyword"
              value={focusKeyword}
              onChange={(e) => onFocusKeywordChange?.(e.target.value)}
              placeholder="Main keyword to optimize for"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Google Search Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border bg-white p-4 dark:bg-white/5">
            <p className="text-sm text-muted-foreground mb-0.5 truncate">
              {score.searchPreview.url}
            </p>
            <p className="text-base font-medium text-blue-700 hover:underline truncate mb-1">
              {score.searchPreview.title}
            </p>
            <p className="text-sm text-green-700 dark:text-green-600 truncate mb-1">
              {score.searchPreview.url}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {score.searchPreview.description}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Social Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-md border">
            {score.socialPreview.image && (
              <div className="aspect-[1200/630] w-full bg-muted flex items-center justify-center">
                <img
                  src={score.socialPreview.image}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none"
                  }}
                />
              </div>
            )}
            <div className="p-3 space-y-1 bg-muted/30">
              <p className="text-xs text-muted-foreground truncate">
                {new URL("https://example.com").hostname}
              </p>
              <p className="text-sm font-medium line-clamp-1">
                {score.socialPreview.title}
              </p>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {score.socialPreview.description}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
