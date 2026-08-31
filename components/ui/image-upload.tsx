"use client"

import type React from "react"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { Upload, X, Loader2, Link2, MoveLeft, MoveRight, Star, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

const MAX_SIZE = 5 * 1024 * 1024
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"]

function isValidImageUrl(value: string) {
  return value.startsWith("/") || /^https?:\/\/.+/.test(value)
}

async function uploadImageFile(file: File, folder: string, bucket: string) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("You must be signed in to upload images.")

  const ext = file.name.split(".").pop()
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const path = `${user.id}/${folder ? `${folder}/` : ""}${uniqueName}`

  const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  })
  if (uploadError) throw uploadError

  const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path)
  return publicUrlData.publicUrl
}

interface ImageUploadProps {
  label?: string
  value: string
  onChange: (url: string) => void
  folder?: string
  bucket?: string
  alt?: string
  onAltChange?: (alt: string) => void
}

export function ImageUpload({
  label = "Image",
  value,
  onChange,
  folder = "",
  bucket = "images",
  alt,
  onAltChange,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [inputKey, setInputKey] = useState(0)
  const [urlInput, setUrlInput] = useState("")
  const [mode, setMode] = useState<"upload" | "url">("upload")
  const { toast } = useToast()

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast({
        title: "Unsupported file type",
        description: "Please upload a JPG, PNG, WEBP, or GIF image.",
        variant: "destructive",
      })
      setInputKey((k) => k + 1)
      return
    }
    if (file.size > MAX_SIZE) {
      toast({ title: "File too large", description: "Images must be under 5MB.", variant: "destructive" })
      setInputKey((k) => k + 1)
      return
    }

    setUploading(true)
    try {
      const url = await uploadImageFile(file, folder, bucket)
      onChange(url)
      setMode("upload")
    } catch (error: unknown) {
      console.error("Error uploading image:", error)
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload image.",
        variant: "destructive",
      })
    } finally {
      setUploading(false)
      setInputKey((k) => k + 1)
    }
  }

  function handleUrlSubmit() {
    const url = urlInput.trim()
    if (!url) return
    if (!isValidImageUrl(url)) {
      toast({
        title: "Invalid image URL",
        description: "Enter a full http(s) URL or a site-relative path.",
        variant: "destructive",
      })
      return
    }
    onChange(url)
    setUrlInput("")
  }

  function switchToUrl() {
    setUrlInput(value || "")
    setMode("url")
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>

      {value ? (
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 rounded-md overflow-hidden border bg-muted">
              <img src={value} alt={alt || label} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange("")}
                className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-background/90 border flex items-center justify-center hover:bg-background"
                aria-label="Remove image"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-xs text-muted-foreground line-clamp-1 break-all">{value}</p>
              <button
                type="button"
                onClick={switchToUrl}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Link2 className="h-3 w-3" />
                Use a URL instead
              </button>
            </div>
          </div>
          {typeof alt === "string" && onAltChange && (
            <Input value={alt} onChange={(e) => onAltChange(e.target.value)} placeholder="Alt text (accessibility)" />
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {mode === "url" ? (
            <div className="flex gap-2">
              <Input
                autoFocus
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleUrlSubmit())}
                placeholder="https://example.com/image.jpg"
              />
              <button
                type="button"
                onClick={handleUrlSubmit}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-muted transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 rounded-md border border-dashed flex items-center justify-center text-muted-foreground">
                <Upload className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-1">
                <Input
                  key={inputKey}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  disabled={uploading}
                />
                {uploading && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" /> Uploading...
                  </p>
                )}
                <p className="text-xs text-muted-foreground">JPG, PNG, WEBP, or GIF. Max 5MB.</p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-muted-foreground">Sources:</span>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={cn("rounded px-1.5 py-0.5 font-medium", mode === "upload" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}
            >
              Upload
            </button>
            <span className="text-muted-foreground">·</span>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={cn("rounded px-1.5 py-0.5 font-medium", mode === "url" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}
            >
              From URL
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface ImageGalleryFieldProps {
  label?: string
  value: string[]
  onChange: (urls: string[]) => void
  folder?: string
  bucket?: string
  max?: number
  alt?: string
  onAltChange?: (alt: string) => void
}

export function ImageGalleryField({
  label = "Gallery",
  value,
  onChange,
  folder = "",
  bucket = "images",
  max = 8,
  alt,
  onAltChange,
}: ImageGalleryFieldProps) {
  const [uploading, setUploading] = useState(false)
  const [inputKey, setInputKey] = useState(0)
  const [urlInput, setUrlInput] = useState("")
  const { toast } = useToast()

  const full = value.length >= max

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return
    if (full) {
      toast({ title: "Gallery full", description: `A maximum of ${max} images is allowed.`, variant: "destructive" })
      setInputKey((k) => k + 1)
      return
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast({
          title: "Unsupported file type",
          description: "Please upload JPG, PNG, WEBP, or GIF images.",
          variant: "destructive",
        })
        continue
      }
      if (file.size > MAX_SIZE) {
        toast({ title: "File too large", description: "Each image must be under 5MB.", variant: "destructive" })
        continue
      }
      setUploading(true)
      try {
        const url = await uploadImageFile(file, folder, bucket)
        onChange([...value, url])
      } catch (error: unknown) {
        console.error("Error uploading image:", error)
        toast({
          title: "Upload failed",
          description: error instanceof Error ? error.message : "Failed to upload image.",
          variant: "destructive",
        })
      } finally {
        setUploading(false)
      }
    }
    setInputKey((k) => k + 1)
  }

  function handleUrlSubmit() {
    const url = urlInput.trim()
    if (!url) return
    if (!isValidImageUrl(url)) {
      toast({
        title: "Invalid image URL",
        description: "Enter a full http(s) URL or a site-relative path.",
        variant: "destructive",
      })
      return
    }
    if (full) {
      toast({ title: "Gallery full", description: `A maximum of ${max} images is allowed.`, variant: "destructive" })
      return
    }
    onChange([...value, url])
    setUrlInput("")
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= value.length) return
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  function setCover(index: number) {
    const next = [...value]
    const [cover] = next.splice(index, 1)
    onChange([cover, ...next])
  }

  return (
    <div className="space-y-3">
      <Label>{label}</Label>

      {value.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {value.map((url, i) => (
            <div key={`${url}-${i}`} className="relative group rounded-md overflow-hidden border bg-muted">
              <div className="relative aspect-square">
                <img src={url} alt={`${label} ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    Cover
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between border-t px-1.5 py-1">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    title="Move earlier"
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  >
                    <MoveLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Move later"
                    disabled={i === value.length - 1}
                    onClick={() => move(i, i + 1)}
                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  >
                    <MoveRight className="h-3.5 w-3.5" />
                  </button>
                  {i !== 0 && (
                    <button
                      type="button"
                      title="Set as cover"
                      onClick={() => setCover(i)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  title="Remove"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          key={inputKey}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          disabled={uploading || full}
          className="sm:max-w-xs"
        />
        {uploading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="flex gap-2">
        <Input
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleUrlSubmit())}
          placeholder="Paste an image URL to add"
          disabled={full}
        />
        <button
          type="button"
          onClick={handleUrlSubmit}
          disabled={full}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-muted disabled:opacity-50 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {typeof alt === "string" && onAltChange && (
        <Input value={alt} onChange={(e) => onAltChange(e.target.value)} placeholder="Alt text (accessibility)" />
      )}

      <p className="text-xs text-muted-foreground">
        {value.length}/{max} images · JPG, PNG, WEBP, or GIF, max 5MB each. First image is the cover.
      </p>
    </div>
  )
}