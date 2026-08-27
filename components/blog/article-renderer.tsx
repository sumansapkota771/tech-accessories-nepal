"use client"

import Image from "next/image"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { BlogBlock } from "@/lib/types"

interface ArticleRendererProps {
  blocks: BlogBlock[]
}

export function ArticleRenderer({ blocks }: ArticleRendererProps) {
  if (!blocks || blocks.length === 0) {
    return <p className="text-muted-foreground italic">No content available.</p>
  }

  return (
    <div className="prose prose-gray max-w-none dark:prose-invert">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "paragraph":
            return (
              <p
                key={index}
                className="text-base leading-relaxed mb-4"
                dangerouslySetInnerHTML={{ __html: block.content || "" }}
              />
            )

          case "heading":
            const Tag = block.level === 3 ? "h3" : "h2"
            return (
              <Tag
                key={index}
                className={cn(
                  "font-bold tracking-tight mt-8 mb-4",
                  block.level === 2 ? "text-2xl" : "text-xl"
                )}
              >
                {block.content}
              </Tag>
            )

          case "image":
            return (
              <figure key={index} className="my-8">
                <div className="relative rounded-xl overflow-hidden">
                  <Image
                    src={block.src || ""}
                    alt={block.alt || "Article image"}
                    width={800}
                    height={450}
                    className="w-full h-auto object-cover"
                  />
                </div>
                {block.caption && (
                  <figcaption className="text-sm text-muted-foreground text-center mt-3">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )

          case "quote":
            return (
              <blockquote
                key={index}
                className="border-l-4 border-primary/30 pl-6 my-8 text-lg italic text-muted-foreground"
              >
                {block.content}
              </blockquote>
            )

          case "callout":
            return (
              <div
                key={index}
                className={cn(
                  "rounded-xl p-5 my-6 border",
                  block.style === "warning" && "bg-yellow-50 border-yellow-200 dark:bg-yellow-950/20 dark:border-yellow-800/30",
                  block.style === "tip" && "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800/30",
                  (!block.style || block.style === "info") && "bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30"
                )}
              >
                <p className="text-sm leading-relaxed">{block.content}</p>
              </div>
            )

          case "divider":
            return (
              <hr key={index} className="my-8 border-border/30" />
            )

          case "product_embed":
            return (
              <div key={index} className="my-8 p-4 border border-border/50 rounded-xl bg-muted/30">
                <Link
                  href={`/products/${block.product_id}`}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View product →
                </Link>
              </div>
            )

          default:
            return null
        }
      })}
    </div>
  )
}
