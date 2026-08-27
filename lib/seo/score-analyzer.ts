export interface SeoScore {
  total: number
  status: "poor" | "needs_work" | "fair" | "good" | "excellent"
  breakdown: {
    technical: { score: number; max: number; issues: string[] }
    content: { score: number; max: number; issues: string[] }
    keywords: { score: number; max: number; issues: string[] }
    readability: { score: number; max: number; issues: string[] }
    links: { score: number; max: number; issues: string[] }
    media: { score: number; max: number; issues: string[] }
    metadata: { score: number; max: number; issues: string[] }
  }
  searchPreview: { title: string; description: string; url: string }
  socialPreview: { title: string; description: string; image: string }
}

export interface SeoInput {
  title?: string
  metaDescription?: string
  slug?: string
  content?: string
  focusKeyword?: string
  coverImage?: string
  coverAlt?: string
  headings?: string[]
  internalLinks?: number
  externalLinks?: number
  images?: { hasAlt: boolean }[]
  readingTime?: number
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function hasKeyword(text: string, keyword: string): boolean {
  if (!keyword) return false
  return text.toLowerCase().includes(keyword.toLowerCase())
}

function getStatus(total: number): SeoScore["status"] {
  if (total >= 90) return "excellent"
  if (total >= 75) return "good"
  if (total >= 60) return "fair"
  if (total >= 40) return "needs_work"
  return "poor"
}

export function analyzeSeo(input: SeoInput): SeoScore {
  const breakdown: SeoScore["breakdown"] = {
    technical: { score: 0, max: 25, issues: [] },
    content: { score: 0, max: 15, issues: [] },
    keywords: { score: 0, max: 15, issues: [] },
    readability: { score: 0, max: 15, issues: [] },
    links: { score: 0, max: 10, issues: [] },
    media: { score: 0, max: 10, issues: [] },
    metadata: { score: 0, max: 10, issues: [] },
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  const slug = input.slug || ""
  const title = input.title || ""
  const metaDescription = input.metaDescription || ""
  const content = input.content || ""
  const keyword = input.focusKeyword || ""

  // --- Title ---
  if (title) {
    breakdown.metadata.score += 3
  } else {
    breakdown.metadata.issues.push("Missing title tag")
  }

  if (title.length >= 30 && title.length <= 60) {
    breakdown.technical.score += 6
  } else if (title) {
    breakdown.technical.issues.push(
      title.length < 30
        ? "Title is too short (aim for 30-60 characters)"
        : "Title is too long (aim for 30-60 characters)"
    )
    if (title.length > 0) breakdown.technical.score += 2
  }

  if (keyword && title && hasKeyword(title, keyword)) {
    breakdown.keywords.score += 4
    breakdown.metadata.score += 2
  } else if (keyword) {
    breakdown.keywords.issues.push("Focus keyword not found in title")
  }

  // --- Meta description ---
  if (metaDescription) {
    breakdown.metadata.score += 2
  } else {
    breakdown.metadata.issues.push("Missing meta description")
  }

  if (metaDescription.length >= 120 && metaDescription.length <= 160) {
    breakdown.metadata.score += 3
  } else if (metaDescription) {
    breakdown.metadata.issues.push(
      metaDescription.length < 120
        ? "Meta description too short (aim for 120-160 characters)"
        : "Meta description too long (aim for 120-160 characters)"
    )
    if (metaDescription.length > 0) breakdown.metadata.score += 1
  }

  if (keyword && metaDescription && hasKeyword(metaDescription, keyword)) {
    breakdown.keywords.score += 2
  } else if (keyword && metaDescription) {
    breakdown.keywords.issues.push("Focus keyword not found in meta description")
  }

  // --- Slug ---
  if (slug) {
    breakdown.technical.score += 3
    const isConcise = slug.split("-").length <= 6
    if (isConcise) {
      breakdown.technical.score += 2
    } else {
      breakdown.technical.issues.push("Slug is too long, keep it concise")
    }

    const isReadable = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    if (isReadable) {
      breakdown.technical.score += 2
    } else {
      breakdown.technical.issues.push("Slug should be lowercase alphanumeric with hyphens")
    }

    if (keyword && hasKeyword(slug, keyword.toLowerCase())) {
      breakdown.keywords.score += 2
    } else if (keyword) {
      breakdown.keywords.issues.push("Focus keyword not found in slug")
    }
  } else {
    breakdown.technical.issues.push("Missing URL slug")
  }

  // --- Content ---
  const wordCount = content ? countWords(content) : 0
  if (wordCount > 300) {
    breakdown.content.score += 5
    breakdown.readability.score += 3
  } else if (wordCount > 0) {
    breakdown.content.issues.push("Content is thin (aim for 300+ words)")
    breakdown.content.score += 1
  } else {
    breakdown.content.issues.push("No content provided")
  }

  const hasParagraphs = content.includes("\n\n") || content.includes("</p>")
  if (hasParagraphs) {
    breakdown.content.score += 2
  } else if (content) {
    breakdown.content.issues.push("Content lacks paragraph breaks")
  }

  // --- Headings ---
  const headings = input.headings || []
  if (headings.length > 0) {
    breakdown.content.score += 3
    breakdown.readability.score += 2
  } else {
    breakdown.content.issues.push("No headings found")
    breakdown.readability.issues.push("Add headings to improve structure")
  }

  const hasMultipleHeadings = headings.length >= 2
  if (hasMultipleHeadings) {
    breakdown.content.score += 2
  } else if (headings.length === 1) {
    breakdown.content.issues.push("Only one heading found, add more subheadings")
  }

  if (keyword && headings.length > 0) {
    const keywordInHeading = headings.some((h) => hasKeyword(h, keyword))
    if (keywordInHeading) {
      breakdown.keywords.score += 3
    } else {
      breakdown.keywords.issues.push("Focus keyword not found in headings")
    }
  }

  // --- Keyword distribution ---
  if (keyword) {
    const firstParagraph = content.split("\n\n")[0] || ""
    if (firstParagraph && hasKeyword(firstParagraph, keyword)) {
      breakdown.keywords.score += 2
    } else {
      breakdown.keywords.issues.push("Focus keyword not found in first paragraph")
    }

    if (content) {
      const occurrences = content.toLowerCase().split(keyword.toLowerCase()).length - 1
      const keywordDensity = occurrences / wordCount
      if (wordCount > 0 && keywordDensity >= 0.005 && keywordDensity <= 0.03) {
        breakdown.keywords.score += 2
      } else if (wordCount > 0) {
        breakdown.keywords.issues.push(
          keywordDensity < 0.005
            ? "Keyword density is too low"
            : "Keyword density is too high, avoid keyword stuffing"
        )
      }
    }
  } else {
    breakdown.keywords.issues.push("No focus keyword set")
  }

  // --- Links ---
  const internalLinks = input.internalLinks ?? 0
  const externalLinks = input.externalLinks ?? 0

  if (internalLinks > 2) {
    breakdown.links.score += 5
  } else if (internalLinks > 0) {
    breakdown.links.score += 2
    breakdown.links.issues.push("Add more internal links (aim for 3+)")
  } else {
    breakdown.links.issues.push("No internal links found")
  }

  if (externalLinks > 0) {
    breakdown.links.score += 5
  } else {
    breakdown.links.issues.push("No external links found")
  }

  // --- Images ---
  const images = input.images || []
  if (images.length > 0) {
    const allHaveAlt = images.every((img) => img.hasAlt)
    if (allHaveAlt) {
      breakdown.media.score += 7
    } else {
      const missingAlt = images.filter((img) => !img.hasAlt).length
      breakdown.media.issues.push(`${missingAlt} image(s) missing alt text`)
      breakdown.media.score += 3
    }
  } else {
    breakdown.media.issues.push("No images found")
  }

  if (input.coverImage) {
    breakdown.media.score += 2
  } else {
    breakdown.media.issues.push("No cover image set")
  }

  // --- Reading time ---
  if (input.readingTime !== undefined) {
    if (input.readingTime >= 2 && input.readingTime <= 10) {
      breakdown.readability.score += 6
    } else if (input.readingTime > 0) {
      breakdown.readability.issues.push(
        input.readingTime < 2
          ? "Reading time is too short"
          : "Reading time is long, consider breaking into sections"
      )
      breakdown.readability.score += 2
    }
  } else if (wordCount > 0) {
    const estimatedMinutes = Math.ceil(wordCount / 200)
    if (estimatedMinutes >= 2 && estimatedMinutes <= 10) {
      breakdown.readability.score += 6
    } else {
      breakdown.readability.score += 2
    }
  }

  const total = Object.values(breakdown).reduce((sum, cat) => sum + cat.score, 0)
  const max = Object.values(breakdown).reduce((sum, cat) => sum + cat.max, 0)
  const percentage = Math.round((total / max) * 100)

  const previewTitle = title || slug.replace(/-/g, " ") || "Untitled"
  const previewDescription =
    metaDescription || content.slice(0, 160).replace(/\n/g, " ") || "No description"
  const previewUrl = slug ? `${siteUrl}/${slug}` : siteUrl

  return {
    total: percentage,
    status: getStatus(percentage),
    breakdown,
    searchPreview: {
      title: previewTitle.length > 60 ? previewTitle.slice(0, 57) + "..." : previewTitle,
      description:
        previewDescription.length > 160
          ? previewDescription.slice(0, 157) + "..."
          : previewDescription,
      url: previewUrl,
    },
    socialPreview: {
      title: previewTitle.length > 70 ? previewTitle.slice(0, 67) + "..." : previewTitle,
      description:
        previewDescription.length > 200
          ? previewDescription.slice(0, 197) + "..."
          : previewDescription,
      image: input.coverImage || `${siteUrl}/og-default.png`,
    },
  }
}
