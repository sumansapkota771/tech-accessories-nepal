"use client"

import { useState } from "react"
import Image from "next/image"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { X, Plus, Eye, EyeOff, Image as ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ProductVariant, ProductVariantOption } from "@/lib/types"
import { ImageUpload } from "@/components/ui/image-upload"

interface ProductVariantsFieldProps {
  value: ProductVariant[]
  onChange: (variants: ProductVariant[]) => void
}

const PRESET_VARIANTS = [
  {
    name: "Color",
    placeholder: "e.g. Red, Blue, Black, White",
    icon: "🎨",
    supportsColor: true,
    supportsImage: true,
  },
  {
    name: "RAM",
    placeholder: "e.g. 4GB, 8GB, 16GB, 32GB",
    icon: "💾",
    supportsColor: false,
    supportsImage: false,
  },
  {
    name: "Storage",
    placeholder: "e.g. 64GB, 128GB, 256GB, 512GB, 1TB",
    icon: "📦",
    supportsColor: false,
    supportsImage: false,
  },
]

// Common color names mapped to hex codes
const COLOR_MAP: Record<string, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  green: "#10B981",
  yellow: "#F59E0B",
  orange: "#F97316",
  purple: "#8B5CF6",
  pink: "#EC4899",
  black: "#000000",
  white: "#FFFFFF",
  gray: "#6B7280",
  grey: "#6B7280",
  silver: "#C0C0C0",
  gold: "#FFD700",
  rose: "#FF007F",
  coral: "#FF7F50",
  navy: "#000080",
  teal: "#008080",
  cyan: "#00FFFF",
  magenta: "#FF00FF",
  lime: "#00FF00",
  brown: "#8B4513",
  beige: "#F5F5DC",
  cream: "#FFFDD0",
  charcoal: "#36454F",
  graphite: "#383838",
  midnight: "#191970",
  space: "#1A1A1A",
  sky: "#87CEEB",
  ocean: "#4B0082",
  forest: "#228B22",
  emerald: "#50C878",
  ruby: "#E0115F",
  sapphire: "#0F52BA",
  amethyst: "#9966CC",
  amber: "#FFBF00",
  bronze: "#CD7F32",
  copper: "#B87333",
  platinum: "#E5E4E2",
  titanium: "#878681",
  champagne: "#F7E7CE",
  lavender: "#E6E6FA",
  mint: "#98FB98",
  peach: "#FFDAB9",
  salmon: "#FA8072",
  turquoise: "#40E0D0",
  ivory: "#FFFFF0",
}

// Function to get color hex from name
function getColorHex(colorName: string): string {
  const lower = colorName.toLowerCase().trim()

  // Direct match
  if (COLOR_MAP[lower]) {
    return COLOR_MAP[lower]
  }

  // Partial match (e.g., "Dark Blue" matches "blue")
  for (const [name, hex] of Object.entries(COLOR_MAP)) {
    if (lower.includes(name) || name.includes(lower)) {
      return hex
    }
  }

  // Default gray
  return "#9CA3AF"
}

export function ProductVariantsField({ value, onChange }: ProductVariantsFieldProps) {
  const [expandedVariants, setExpandedVariants] = useState<Set<string>>(
    new Set(value.map((v) => v.name))
  )

  const toggleVariant = (variantName: string) => {
    const newExpanded = new Set(expandedVariants)
    if (newExpanded.has(variantName)) {
      newExpanded.delete(variantName)
      onChange(value.filter((v) => v.name !== variantName))
    } else {
      newExpanded.add(variantName)
      onChange([...value, { name: variantName, options: [], option_details: [] }])
    }
    setExpandedVariants(newExpanded)
  }

  const addOption = (variantName: string, newOption: string) => {
    const trimmed = newOption.trim()
    if (!trimmed) return

    const variant = value.find((v) => v.name === variantName)
    if (variant) {
      if (!variant.options.includes(trimmed)) {
        const preset = PRESET_VARIANTS.find(p => p.name === variantName)
        const newOptionDetail: ProductVariantOption = {
          value: trimmed,
          available: true,
          color_code: preset?.supportsColor ? getColorHex(trimmed) : undefined,
          image_url: undefined,
        }

        onChange(
          value.map((v) =>
            v.name === variantName
              ? {
                  ...v,
                  options: [...v.options, trimmed],
                  option_details: [...(v.option_details || []), newOptionDetail],
                }
              : v
          )
        )
      }
    }
  }

  const removeOption = (variantName: string, optionToRemove: string) => {
    const variant = value.find((v) => v.name === variantName)
    if (variant) {
      const newOptions = variant.options.filter((o) => o !== optionToRemove)
      const newDetails = (variant.option_details || []).filter((d) => d.value !== optionToRemove)
      onChange(
        value.map((v) =>
          v.name === variantName ? { ...v, options: newOptions, option_details: newDetails } : v
        )
      )
    }
  }

  const toggleAvailability = (variantName: string, optionValue: string) => {
    const variant = value.find((v) => v.name === variantName)
    if (variant && variant.option_details) {
      const newDetails = variant.option_details.map((d) =>
        d.value === optionValue ? { ...d, available: !d.available } : d
      )
      onChange(
        value.map((v) =>
          v.name === variantName ? { ...v, option_details: newDetails } : v
        )
      )
    }
  }

  const updateColorCode = (variantName: string, optionValue: string, colorCode: string) => {
    const variant = value.find((v) => v.name === variantName)
    if (variant && variant.option_details) {
      const newDetails = variant.option_details.map((d) =>
        d.value === optionValue ? { ...d, color_code: colorCode } : d
      )
      onChange(
        value.map((v) =>
          v.name === variantName ? { ...v, option_details: newDetails } : v
        )
      )
    }
  }

  const updateOptionImage = (variantName: string, optionValue: string, imageUrl: string) => {
    const variant = value.find((v) => v.name === variantName)
    if (variant && variant.option_details) {
      const newDetails = variant.option_details.map((d) =>
        d.value === optionValue ? { ...d, image_url: imageUrl || undefined } : d
      )
      onChange(
        value.map((v) =>
          v.name === variantName ? { ...v, option_details: newDetails } : v
        )
      )
    }
  }

  const getOptionDetail = (variantName: string, optionValue: string): ProductVariantOption | undefined => {
    const variant = value.find((v) => v.name === variantName)
    return variant?.option_details?.find((d) => d.value === optionValue)
  }

  return (
    <div className="space-y-4 p-4 border border-border rounded-md bg-muted/30">
      <div>
        <Label className="text-base font-semibold">Product Variants</Label>
        <p className="text-xs text-muted-foreground mt-1">
          Add variants like color, RAM, or storage. Customers will select these options when purchasing.
        </p>
      </div>

      <div className="space-y-3">
        {PRESET_VARIANTS.map((preset) => {
          const isEnabled = expandedVariants.has(preset.name)
          const variant = value.find((v) => v.name === preset.name)

          return (
            <div
              key={preset.name}
              className={cn(
                "border border-border rounded-md bg-background transition-all",
                isEnabled && "ring-2 ring-primary/20"
              )}
            >
              <div className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id={`variant-${preset.name}`}
                    checked={isEnabled}
                    onChange={() => toggleVariant(preset.name)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <Label
                    htmlFor={`variant-${preset.name}`}
                    className="text-sm font-medium cursor-pointer flex items-center gap-2"
                  >
                    <span className="text-lg">{preset.icon}</span>
                    <span>{preset.name}</span>
                  </Label>
                </div>

                {isEnabled && variant && variant.options.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {variant.options.length} option{variant.options.length !== 1 ? 's' : ''}
                  </Badge>
                )}
              </div>

              {isEnabled && (
                <div className="px-3 pb-3 space-y-3">
                  {/* Add new option */}
                  <VariantOptionInput
                    preset={preset}
                    onAdd={(option) => addOption(preset.name, option)}
                  />

                  {/* Display existing options */}
                  {variant && variant.options.length > 0 && (
                    <div className="space-y-2">
                      {variant.options.map((option) => {
                        const detail = getOptionDetail(preset.name, option)
                        const isAvailable = detail?.available !== false

                        return (
                          <div
                            key={option}
                            className={cn(
                              "p-3 border rounded-md space-y-2 transition-all",
                              !isAvailable && "opacity-50 bg-muted"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {/* Color swatch for Color variant */}
                                {preset.supportsColor && detail?.color_code && (
                                  <div
                                    className="w-8 h-8 rounded-full border-2 border-border shadow-sm"
                                    style={{ backgroundColor: detail.color_code }}
                                    title={option}
                                  />
                                )}
                                <span className={cn(
                                  "font-medium text-sm",
                                  !isAvailable && "line-through text-muted-foreground"
                                )}>
                                  {option}
                                </span>
                                {!isAvailable && (
                                  <Badge variant="destructive" className="text-xs">
                                    Unavailable
                                  </Badge>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                {/* Toggle availability */}
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => toggleAvailability(preset.name, option)}
                                  title={isAvailable ? "Mark as unavailable" : "Mark as available"}
                                >
                                  {isAvailable ? (
                                    <Eye className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </Button>

                                {/* Remove option */}
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => removeOption(preset.name, option)}
                                >
                                  <X className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>

                            {/* Color picker for Color variant */}
                            {preset.supportsColor && (
                              <div className="flex items-center gap-2">
                                <Label className="text-xs text-muted-foreground">Color:</Label>
                                <input
                                  type="color"
                                  value={detail?.color_code || "#9CA3AF"}
                                  onChange={(e) => updateColorCode(preset.name, option, e.target.value)}
                                  className="w-8 h-8 rounded cursor-pointer"
                                />
                                <Input
                                  value={detail?.color_code || ""}
                                  onChange={(e) => updateColorCode(preset.name, option, e.target.value)}
                                  placeholder="#HEX"
                                  className="w-24 h-8 text-xs font-mono"
                                />
                              </div>
                            )}

                            {/* Image upload for Color variant */}
                            {preset.supportsImage && (
                              <div className="space-y-1">
                                <Label className="text-xs text-muted-foreground">
                                  Product image for this color:
                                </Label>
                                <div className="flex gap-2 items-start">
                                  <div className="flex-1">
                                    <Input
                                      value={detail?.image_url || ""}
                                      onChange={(e) => updateOptionImage(preset.name, option, e.target.value)}
                                      placeholder="Image URL (optional - shows when this color is selected)"
                                      className="text-xs"
                                    />
                                  </div>
                                  {detail?.image_url && (
                                    <div className="relative w-12 h-12 shrink-0 rounded border overflow-hidden bg-muted">
                                      <Image src={detail.image_url} alt={option} fill sizes="48px" className="object-cover" />
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {value.length > 0 && value.some(v => v.options.length > 0) && (
        <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-md">
          <p className="text-xs font-medium text-primary mb-2">✓ Active Variants Summary:</p>
          <div className="space-y-1">
            {value.filter(v => v.options.length > 0).map((variant) => (
              <div key={variant.name} className="text-xs">
                <span className="font-medium">{variant.name}:</span>{" "}
                <span className="text-muted-foreground">
                  {variant.options.map(opt => {
                    const detail = variant.option_details?.find(d => d.value === opt)
                    const available = detail?.available !== false
                    return available ? opt : `${opt} (unavailable)`
                  }).join(", ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Separate component for adding new options
function VariantOptionInput({
  preset,
  onAdd,
}: {
  preset: typeof PRESET_VARIANTS[0]
  onAdd: (option: string) => void
}) {
  const [inputValue, setInputValue] = useState("")

  return (
    <div className="flex gap-2">
      <Input
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            onAdd(inputValue)
            setInputValue("")
          }
        }}
        placeholder={preset.placeholder}
        className="text-sm"
      />
      <Button
        type="button"
        size="sm"
        onClick={() => {
          onAdd(inputValue)
          setInputValue("")
        }}
        disabled={!inputValue.trim()}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}
