"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ProductVariant } from "@/lib/types"

interface ProductVariantSelectorProps {
  variants: ProductVariant[]
  onSelectionChange: (selections: Record<string, string>) => void
  onImageChange?: (imageUrl: string | null) => void
  className?: string
}

export function ProductVariantSelector({
  variants,
  onSelectionChange,
  onImageChange,
  className,
}: ProductVariantSelectorProps) {
  const [selections, setSelections] = useState<Record<string, string>>({})

  // Initialize with first available option of each variant
  useEffect(() => {
    const initial: Record<string, string> = {}
    variants.forEach((variant) => {
      // Find first available option
      const firstAvailable = variant.option_details?.find(d => d.available !== false)
      if (firstAvailable) {
        initial[variant.name] = firstAvailable.value
      } else if (variant.options.length > 0) {
        initial[variant.name] = variant.options[0]
      }
    })
    setSelections(initial)
    onSelectionChange(initial)

    // Set initial image for color variant
    const colorVariant = variants.find(v => v.name === "Color")
    if (colorVariant && initial["Color"]) {
      const colorDetail = colorVariant.option_details?.find(d => d.value === initial["Color"])
      if (colorDetail?.image_url && onImageChange) {
        onImageChange(colorDetail.image_url)
      }
    }
  }, [variants])

  const handleSelection = (variantName: string, option: string) => {
    const newSelections = { ...selections, [variantName]: option }
    setSelections(newSelections)
    onSelectionChange(newSelections)

    // Update image if color is selected
    if (variantName === "Color") {
      const colorVariant = variants.find(v => v.name === "Color")
      const colorDetail = colorVariant?.option_details?.find(d => d.value === option)
      if (onImageChange) {
        onImageChange(colorDetail?.image_url || null)
      }
    }
  }

  if (!variants || variants.length === 0) {
    return null
  }

  return (
    <div className={cn("space-y-5", className)}>
      {variants.map((variant) => {
        if (!variant.options || variant.options.length === 0) return null

        const selectedOption = selections[variant.name]
        const isColorVariant = variant.name === "Color"

        return (
          <div key={variant.name} className="space-y-2">
            <Label className="text-sm font-semibold text-[var(--ink)]">
              {variant.name}
              {selectedOption && (
                <span className="ml-2 text-[var(--ink-3)] font-normal">
                  ({selectedOption})
                </span>
              )}
            </Label>

            <div className="flex flex-wrap gap-2">
              {variant.options.map((option) => {
                const isSelected = selectedOption === option
                const detail = variant.option_details?.find(d => d.value === option)
                const isAvailable = detail?.available !== false

                // For Color variant, show color swatch
                if (isColorVariant && detail?.color_code) {
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => isAvailable && handleSelection(variant.name, option)}
                      disabled={!isAvailable}
                      title={`${option}${!isAvailable ? ' (Unavailable)' : ''}`}
                      className={cn(
                        "relative group transition-all duration-200",
                        !isAvailable && "cursor-not-allowed opacity-40"
                      )}
                    >
                      {/* Color swatch */}
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full border-2 transition-all",
                          "hover:scale-110 hover:shadow-lg",
                          isSelected
                            ? "border-[var(--signal)] ring-2 ring-[var(--signal)]/30 scale-110 shadow-md"
                            : "border-[var(--rule)]",
                          !isAvailable && "grayscale"
                        )}
                        style={{ backgroundColor: detail.color_code }}
                      />

                      {/* Unavailable indicator */}
                      {!isAvailable && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-full h-0.5 bg-destructive rotate-45 transform origin-center" />
                        </div>
                      )}

                      {/* Selected checkmark */}
                      {isSelected && isAvailable && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-[var(--signal)] rounded-full flex items-center justify-center shadow-sm">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}

                      {/* Tooltip */}
                      <span className="sr-only">{option}</span>
                    </button>
                  )
                }

                // For other variants, show button
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => isAvailable && handleSelection(variant.name, option)}
                    disabled={!isAvailable}
                    className={cn(
                      "px-4 py-2 rounded-md border text-sm font-medium transition-all duration-200 relative",
                      "hover:border-[var(--signal)] hover:bg-[var(--signal-wash)]",
                      !isAvailable && "opacity-40 cursor-not-allowed line-through",
                      isSelected
                        ? "border-[var(--signal)] bg-[var(--signal)] text-white shadow-sm"
                        : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
                    )}
                  >
                    {option}
                    {!isAvailable && (
                      <span className="ml-1 text-xs">(Unavailable)</span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Unavailable message */}
            {variant.options.some(opt => {
              const detail = variant.option_details?.find(d => d.value === opt)
              return detail?.available === false
            }) && (
              <p className="text-xs text-muted-foreground mt-1">
                Some options are currently unavailable
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
