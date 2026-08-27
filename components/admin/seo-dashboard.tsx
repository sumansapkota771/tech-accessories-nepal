"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { analyzeSeo, type SeoInput } from "@/lib/seo/score-analyzer"
import { Search, AlertCircle, Globe } from "lucide-react"

function ScoreBadge({ score, status }: { score: number; status: string }) {
  const color =
    status === "excellent" ? "bg-emerald-100 text-emerald-700" :
    status === "good" ? "bg-green-100 text-green-700" :
    status === "fair" ? "bg-yellow-100 text-yellow-700" :
    status === "needs_work" ? "bg-orange-100 text-orange-700" :
    "bg-red-100 text-red-700"

  return (
    <Badge className={`${color} border-0 font-semibold`}>
      {score}%
    </Badge>
  )
}

function CategoryBar({ label, score, max }: { label: string; score: number; max: number }) {
  const pct = max > 0 ? Math.round((score / max) * 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="capitalize">{label}</span>
        <span className="text-muted-foreground">{score}/{max}</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export function SeoDashboard() {
  const [input, setInput] = useState<SeoInput>({
    title: "",
    metaDescription: "",
    slug: "",
    content: "",
    focusKeyword: "",
  })
  const [result, setResult] = useState<ReturnType<typeof analyzeSeo> | null>(null)

  const analyze = useCallback(() => {
    const res = analyzeSeo({
      ...input,
      headings: [],
      internalLinks: 0,
      externalLinks: 0,
      images: [],
    })
    setResult(res)
  }, [input])

  useEffect(() => {
    const timer = setTimeout(analyze, 300)
    return () => clearTimeout(timer)
  }, [analyze])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            SEO Analyzer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Page Title</label>
            <Input
              value={input.title || ""}
              onChange={(e) => setInput((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Best USB-C Hubs in Nepal 2026"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {(input.title || "").length}/70 characters
            </p>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Meta Description</label>
            <Textarea
              value={input.metaDescription || ""}
              onChange={(e) => setInput((p) => ({ ...p, metaDescription: e.target.value }))}
              placeholder="A compelling description for search results..."
              rows={2}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {(input.metaDescription || "").length}/160 characters
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">URL Slug</label>
              <Input
                value={input.slug || ""}
                onChange={(e) => setInput((p) => ({ ...p, slug: e.target.value }))}
                placeholder="best-usb-c-hubs-nepal"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Focus Keyword</label>
              <Input
                value={input.focusKeyword || ""}
                onChange={(e) => setInput((p) => ({ ...p, focusKeyword: e.target.value }))}
                placeholder="usb-c hub nepal"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Content (plain text)</label>
            <Textarea
              value={input.content || ""}
              onChange={(e) => setInput((p) => ({ ...p, content: e.target.value }))}
              placeholder="Paste your page content here..."
              rows={6}
            />
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Analysis Results</CardTitle>
              <ScoreBadge score={result.total} status={result.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(result.breakdown).map(([key, cat]) => (
                <CategoryBar key={key} label={key} score={cat.score} max={cat.max} />
              ))}
            </div>

            {Object.entries(result.breakdown).map(([key, cat]) =>
              cat.issues.length > 0 ? (
                <div key={key}>
                  <h4 className="text-sm font-medium capitalize mb-2 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    {key} Issues
                  </h4>
                  <ul className="space-y-1">
                    {cat.issues.map((issue, i) => (
                      <li key={i} className="text-sm text-muted-foreground pl-6">
                        • {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null
            )}

            <div className="border border-border/50 rounded-xl p-5 bg-muted/30">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Google Search Preview
              </h4>
              <div className="space-y-1">
                <p className="text-blue-700 dark:text-blue-400 text-base font-normal truncate">
                  {result.searchPreview.title}
                </p>
                <p className="text-green-700 dark:text-green-400 text-xs truncate">
                  {result.searchPreview.url}
                </p>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {result.searchPreview.description}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
