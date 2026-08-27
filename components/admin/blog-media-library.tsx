"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, ImageIcon, ExternalLink } from "lucide-react"

interface BlogMediaLibraryProps {
  onSelect: (url: string, alt: string) => void
}

export function BlogMediaLibrary({ onSelect }: BlogMediaLibraryProps) {
  const [url, setUrl] = useState("")
  const [alt, setAlt] = useState("")
  const [urlError, setUrlError] = useState("")

  const handleUse = () => {
    if (!url.trim()) {
      setUrlError("Please enter an image URL")
      return
    }
    onSelect(url.trim(), alt.trim())
    setUrl("")
    setAlt("")
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Add Image by URL</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label htmlFor="media-url" className="sr-only">Image URL</label>
            <Input
              id="media-url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                setUrlError("")
              }}
              placeholder="https://example.com/image.jpg"
              type="url"
              className={cn(urlError && "border-destructive")}
            />
            {urlError && (
              <p className="mt-1 text-xs text-destructive">{urlError}</p>
            )}
          </div>
          <div>
            <label htmlFor="media-alt" className="sr-only">Alt text</label>
            <Input
              id="media-alt"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Describe this image (alt text)"
            />
          </div>

          {url && (
            <div className="overflow-hidden rounded-md border">
              <div className="aspect-video w-full bg-muted flex items-center justify-center">
                <img
                  src={url}
                  alt={alt || "Preview"}
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    e.currentTarget.src = ""
                    e.currentTarget.alt = "Failed to load image"
                  }}
                />
              </div>
            </div>
          )}

          <Button
            type="button"
            onClick={handleUse}
            disabled={!url.trim()}
            className="w-full"
          >
            <ExternalLink className="size-4" />
            Use This Image
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Image Library</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-md border bg-muted/50 flex items-center justify-center"
              >
                <ImageIcon className="size-6 text-muted-foreground/30" />
              </div>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Image library coming soon
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Upload</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center">
            <Upload className="mb-3 size-8 text-muted-foreground/40" />
            <p className="text-sm font-medium">Drag & drop or click to upload</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Storage integration coming soon
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
