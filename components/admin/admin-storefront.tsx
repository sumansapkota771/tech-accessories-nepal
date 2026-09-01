"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { RefreshCw, Plus, Pencil, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, Copy } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ImageUpload } from "@/components/ui/image-upload"
import {
  getAdminNavigation,
  getAdminHomepageSections,
  getAdminBrands,
  getAdminMakerProjects,
  getAdminProductOptions,
  getAdminCategoryOptions,
  createNavigationItem,
  updateNavigationItem,
  deleteNavigationItem,
  updateHomepageSection,
  reorderHomepageSections,
  createHomepageSection,
  duplicateHomepageSection,
  deleteHomepageSection,
  createBrand,
  updateBrand,
  createMakerProject,
  updateMakerProject,
  deleteMakerProject,
} from "@/lib/actions/catalog"
import type { NavigationItem, NavigationMenu, HomepageSection, MakerProject, Brand } from "@/lib/types"

const NAV_TYPES = ["link", "category", "brand", "collection", "divider", "group"]
const SECTION_TYPES = [
  { value: "hero", label: "Hero" },
  { value: "category_discovery", label: "Category discovery" },
  { value: "best_sellers", label: "Best sellers" },
  { value: "trending", label: "Trending" },
  { value: "popular_category", label: "Popular category" },
  { value: "popular_brand", label: "Popular brand" },
  { value: "deals", label: "Deals" },
  { value: "new_arrivals", label: "New arrivals" },
  { value: "student_maker", label: "Student & Maker" },
  { value: "articles", label: "Articles" },
  { value: "testimonials", label: "Testimonials" },
  { value: "trust", label: "Trust strip" },
  { value: "cta", label: "CTA" },
  { value: "stats", label: "Statistics" },
]
const LAYOUTS = ["grid", "list", "banner", "carousel"]
const SOURCES = ["auto", "manual", "hybrid"]

export function AdminStorefront() {
  return (
    <Tabs defaultValue="navigation" className="space-y-6 p-4">
      <TabsList>
        <TabsTrigger value="navigation">Navigation</TabsTrigger>
        <TabsTrigger value="homepage">Homepage</TabsTrigger>
        <TabsTrigger value="brands">Brands</TabsTrigger>
        <TabsTrigger value="maker">Maker Projects</TabsTrigger>
      </TabsList>
      <TabsContent value="navigation">
        <NavManager />
      </TabsContent>
      <TabsContent value="homepage">
        <HomepageManager />
      </TabsContent>
      <TabsContent value="brands">
        <BrandsManager />
      </TabsContent>
      <TabsContent value="maker">
        <MakerProjectsManager />
      </TabsContent>
    </Tabs>
  )
}

// ---------------------------------------------------------------------------
// Navigation manager
// ---------------------------------------------------------------------------

function NavManager() {
  const [menus, setMenus] = useState<NavigationMenu[]>([])
  const [items, setItems] = useState<NavigationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<(NavigationItem & { menu_key?: string }) | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getAdminNavigation()
    if (res.success) {
      setMenus(res.menus as unknown as NavigationMenu[])
      setItems(res.items as unknown as NavigationItem[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (data: {
    label: string
    type: string
    url?: string
    badge?: string
    opens_in_new_tab?: boolean
    is_active?: boolean
  }) => {
    if (editing?.id) {
      const res = await updateNavigationItem(editing.id, data)
      setNotice({ ok: res.success, text: res.success ? "Item updated" : res.error || "Failed" })
    } else if (creating) {
      const res = await createNavigationItem("header_main", data)
      setNotice({ ok: res.success, text: res.success ? "Item created" : res.error || "Failed" })
    }
    setEditing(null)
    setCreating(false)
    load()
  }

  const toggle = async (item: NavigationItem) => {
    await updateNavigationItem(item.id, { is_active: !item.is_active })
    load()
  }

  const remove = async (item: NavigationItem) => {
    await deleteNavigationItem(item.id)
    load()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Navigation</CardTitle>
          <CardDescription>Top-level header menu items (header_main). Category and brand panels auto-fill from the catalog.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add item
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {notice && (
          <div className={`mb-3 rounded-md px-3 py-2 text-sm ${notice.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {notice.text}
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Menu</TableHead>
              <TableHead className="text-right">Order</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items
              .filter((i) => i.is_active)
              .concat(items.filter((i) => !i.is_active))
              .map((item) => {
                const menu = menus.find((m) => m.id === item.menu_id)
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {item.label}
                      {item.badge && <Badge className="ml-2">{item.badge}</Badge>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{item.type}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{menu?.name || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{item.sort_order}</TableCell>
                    <TableCell>
                      <Badge variant={item.is_active ? "default" : "outline"}>{item.is_active ? "Active" : "Hidden"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditing({ ...item, menu_key: menu?.key })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggle(item)}>
                          {item.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600" onClick={() => remove(item)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No navigation items yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      {(creating || editing) && (
        <NavItemDialog
          item={editing}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSave={save}
        />
      )}
    </Card>
  )
}

function NavItemDialog({
  item,
  onClose,
  onSave,
}: {
  item: (NavigationItem & { menu_key?: string }) | null
  onClose: () => void
  onSave: (data: {
    label: string
    type: string
    url?: string
    badge?: string
    opens_in_new_tab?: boolean
    is_active?: boolean
    sort_order?: number
  }) => void
}) {
  const [label, setLabel] = useState(item?.label ?? "")
  const [type, setType] = useState<string>(item?.type ?? "link")
  const [url, setUrl] = useState(item?.url ?? "")
  const [badge, setBadge] = useState(item?.badge ?? "")
  const [open, setOpen] = useState(true)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit navigation item" : "Add navigation item"}</DialogTitle>
          <DialogDescription>
            Items are rendered in order under the header menu. Use <code>category</code> or <code>brand</code> types to
            auto-fill a panel; <code>link</code> points to a URL.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="label">Label</Label>
              <Input id="label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Shop Categories" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NAV_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="url">URL (for link type)</Label>
            <Input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/deals" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="badge">Badge (optional)</Label>
            <Input id="badge" value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="New" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() =>
              onSave({
                label,
                type,
                url: url ? url : undefined,
                badge: badge ? badge : undefined,
                sort_order: item?.sort_order ?? 0,
                opens_in_new_tab: item?.opens_in_new_tab ?? false,
                is_active: item?.is_active ?? true,
              })
            }
            disabled={!label.trim()}
          >
            {item ? "Save changes" : "Add item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Homepage sections manager
// ---------------------------------------------------------------------------

function HomepageManager() {
  const [sections, setSections] = useState<HomepageSection[]>([])
  const [products, setProducts] = useState<{ id: string; name: string }[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<HomepageSection | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const [sectionsRes, productsRes, categoriesRes, brandsRes] = await Promise.all([
      getAdminHomepageSections(),
      getAdminProductOptions(),
      getAdminCategoryOptions(),
      getAdminBrands(),
    ])
    if (sectionsRes.success) setSections(sectionsRes.sections as unknown as HomepageSection[])
    if (productsRes.success) setProducts(productsRes.products as unknown as { id: string; name: string }[])
    if (categoriesRes.success) setCategories(categoriesRes.categories as unknown as { id: string; name: string }[])
    if (brandsRes.success) setBrands(brandsRes.brands as unknown as Brand[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (sectionKey: string, data: Parameters<typeof updateHomepageSection>[1]) => {
    const res = await updateHomepageSection(sectionKey, data)
    setNotice({ ok: res.success, text: res.success ? "Section updated" : res.error || "Failed" })
    setEditing(null)
    load()
  }

  const create = async (data: { section_type: string; title?: string }) => {
    const type = data.section_type as Parameters<typeof createHomepageSection>[0]
    const res = await createHomepageSection(type, { title: data.title || null })
    setNotice({ ok: res.success, text: res.success ? "Section created" : res.error || "Failed" })
    setCreating(false)
    load()
  }

  const duplicate = async (sectionKey: string) => {
    const res = await duplicateHomepageSection(sectionKey)
    setNotice({ ok: res.success, text: res.success ? "Section duplicated" : res.error || "Failed" })
    load()
  }

  const remove = async (section: HomepageSection) => {
    if (!window.confirm(`Delete the "${section.title || section.section_key}" section?`)) return
    const res = await deleteHomepageSection(section.section_key)
    setNotice({ ok: res.success, text: res.success ? "Section deleted" : res.error || "Failed" })
    load()
  }

  const move = async (key: string, dir: -1 | 1) => {
    const ordered = [...sections]
    const index = ordered.findIndex((s) => s.section_key === key)
    const target = index + dir
    if (index < 0 || target < 0 || target >= ordered.length) return
    ;[ordered[index], ordered[target]] = [ordered[target], ordered[index]]
    const res = await reorderHomepageSections(ordered.map((s) => s.section_key))
    setNotice({ ok: res.success, text: res.success ? "Order updated" : res.error || "Failed" })
    load()
  }

  const toggle = async (section: HomepageSection) => {
    await updateHomepageSection(section.section_key, { is_active: !section.is_active })
    load()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Homepage</CardTitle>
          <CardDescription>Reorder, duplicate, edit or delete the sections rendered on the landing page. Product grids read from the catalog unless pinned manually.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add section
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {notice && (
          <div className={`mb-3 rounded-md px-3 py-2 text-sm ${notice.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {notice.text}
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Order</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sections.map((section, index) => (
              <TableRow key={section.section_key}>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === 0} onClick={() => move(section.section_key, -1)}>
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6" disabled={index === sections.length - 1} onClick={() => move(section.section_key, 1)}>
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                    <span className="ml-1 tabular-nums text-muted-foreground">{index + 1}</span>
                  </div>
                </TableCell>
                <TableCell className="font-medium">
                  {section.title || section.section_key}
                  <span className="block text-xs text-muted-foreground">{section.section_key}</span>
                </TableCell>
                <TableCell><Badge variant="secondary">{section.section_type}</Badge></TableCell>
                <TableCell className="text-muted-foreground">{section.source}</TableCell>
                <TableCell>
                  <Badge variant={section.is_active ? "default" : "outline"}>{section.is_active ? "Visible" : "Hidden"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(section)} title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => duplicate(section.section_key)} title="Duplicate">
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggle(section)}>
                      {section.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => remove(section)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {sections.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No homepage sections.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      {creating && (
        <NewSectionDialog
          onClose={() => setCreating(false)}
          onSave={create}
        />
      )}

      {editing && (
        <HomepageSectionDialog
          section={editing}
          products={products}
          categories={categories}
          brands={brands}
          onClose={() => setEditing(null)}
          onSave={(data) => save(editing.section_key, data)}
        />
      )}
    </Card>
  )
}

function NewSectionDialog({
  onClose,
  onSave,
}: {
  onClose: () => void
  onSave: (data: { section_type: string; title?: string }) => void
}) {
  const [sectionType, setSectionType] = useState("best_sellers")
  const [title, setTitle] = useState("")
  const [open, setOpen] = useState(true)
  const selected = SECTION_TYPES.find((s) => s.value === sectionType)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add homepage section</DialogTitle>
          <DialogDescription>Pick a section type. Use the sample section libraries below to preview the frontend component you want.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Section type</Label>
            <Select value={sectionType} onValueChange={setSectionType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {SECTION_TYPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected && (
              <p className="text-xs text-muted-foreground">Adding a <code>{selected.value}</code> section.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-title">Title (optional)</Label>
            <Input id="new-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Section heading" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave({ section_type: sectionType, title: title || undefined })}>
            Add section
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function HomepageSectionDialog({
  section,
  products,
  categories,
  brands,
  onClose,
  onSave,
}: {
  section: HomepageSection
  products: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  brands: Brand[]
  onClose: () => void
  onSave: (data: Parameters<typeof updateHomepageSection>[1]) => void
}) {
  const [title, setTitle] = useState(section.title ?? "")
  const [eyebrow, setEyebrow] = useState(section.eyebrow ?? "")
  const [description, setDescription] = useState(section.description ?? "")
  const [ctaText, setCtaText] = useState(section.cta_text ?? "")
  const [ctaUrl, setCtaUrl] = useState(section.cta_url ?? "")
  const [source, setSource] = useState<string>(section.source)
  const [layout, setLayout] = useState<string>(section.layout ?? "grid")
  const [showTitle, setShowTitle] = useState(section.show_title)
  const [categoryId, setCategoryId] = useState(section.category_id ?? "")
  const [brandId, setBrandId] = useState(section.brand_id ?? "")
  const [productCount, setProductCount] = useState(String(section.product_count ?? 4))
  const [open, setOpen] = useState(true)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit homepage section</DialogTitle>
          <DialogDescription>
            {section.section_type} · <code>{section.section_key}</code>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Section heading" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="eyebrow">Eyebrow</Label>
              <Input id="eyebrow" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} placeholder="Collection" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="count">Product count</Label>
              <Input id="count" value={productCount} onChange={(e) => setProductCount(e.target.value)} inputMode="numeric" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cta-text">CTA text</Label>
              <Input id="cta-text" value={ctaText} onChange={(e) => setCtaText(e.target.value)} placeholder="View all" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cta-url">CTA link</Label>
              <Input id="cta-url" value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="/products" />
            </div>
          </div>
          {section.section_type === "popular_category" && (
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger><SelectValue placeholder="Pick a category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {section.section_type === "popular_brand" && (
            <div className="space-y-1.5">
              <Label>Brand</Label>
              <Select value={brandId} onValueChange={setBrandId}>
                <SelectTrigger><SelectValue placeholder="Pick a brand" /></SelectTrigger>
                <SelectContent>
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Layout</Label>
              <Select value={layout} onValueChange={setLayout}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LAYOUTS.map((l) => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Products source</Label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            {source === "auto" && "Latest active products fill the section automatically."}
            {source === "manual" && "Only pinned products below are shown."}
            {source === "hybrid" && "Pinned products first, then automatic fill to reach the count."}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="show-title"
              checked={showTitle}
              onChange={(e) => setShowTitle(e.target.checked)}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <Label htmlFor="show-title">Show section heading</Label>
          </div>
          {products.length > 0 && (source === "manual" || source === "hybrid") && (
            <div className="space-y-1.5">
              <Label>Pinned products</Label>
              <div className="max-h-48 space-y-1 overflow-y-auto border rounded-md p-2">
                {products.map((p) => {
                  const pinned = (section.product_ids ?? []) as string[]
                  const checked = pinned.includes(p.id)
                  return (
                    <label key={p.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        defaultChecked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...pinned, p.id]
                            : pinned.filter((id) => id !== p.id)
                          section.product_ids = next
                        }}
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() =>
              onSave({
                title: title || null,
                eyebrow: eyebrow || null,
                description: description || null,
                cta_text: ctaText || null,
                cta_url: ctaUrl || null,
                source,
                layout,
                show_title: showTitle,
                category_id: categoryId || null,
                brand_id: brandId || null,
                product_count: Number(productCount) || 4,
                product_ids: (section.product_ids ?? []) as string[],
              })
            }
          >
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Brands manager
// ---------------------------------------------------------------------------

function BrandsManager() {
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Brand | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getAdminBrands()
    if (res.success) setBrands(res.brands as unknown as Brand[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (data: { name: string; slug: string; description?: string; logo_url?: string }) => {
    const res = editing
      ? await updateBrand(editing.id, data as Parameters<typeof updateBrand>[1])
      : await createBrand(data)
    setNotice({ ok: res.success, text: res.success ? (editing ? "Brand updated" : "Brand created") : res.error || "Failed" })
    setEditing(null)
    setCreating(false)
    load()
  }

  const toggle = async (brand: Brand) => {
    await updateBrand(brand.id, { is_active: !brand.is_active })
    load()
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Brands</CardTitle>
          <CardDescription>Brand pages and nav tiles. The brands catalog syncs from product brand text at checkout manage time.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add brand
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {notice && (
          <div className={`mb-3 rounded-md px-3 py-2 text-sm ${notice.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {notice.text}
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Brand</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {brands.map((brand) => (
              <TableRow key={brand.id}>
                <TableCell className="font-medium">{brand.name}</TableCell>
                <TableCell className="text-muted-foreground">/brands/{brand.slug}</TableCell>
                <TableCell>
                  <Badge variant={brand.is_active ? "default" : "outline"}>{brand.is_active ? "Active" : "Hidden"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(brand)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggle(brand)}>
                      {brand.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {brands.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No brands yet.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      {(creating || editing) && (
        <BrandDialog
          brand={editing}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSave={save}
        />
      )}
    </Card>
  )
}

function BrandDialog({
  brand,
  onClose,
  onSave,
}: {
  brand: Brand | null
  onClose: () => void
  onSave: (data: { name: string; slug: string; description?: string; logo_url?: string }) => void
}) {
  const [name, setName] = useState(brand?.name ?? "")
  const [slug, setSlug] = useState(brand?.slug ?? "")
  const [description, setDescription] = useState(brand?.description ?? "")
  const [logoUrl, setLogoUrl] = useState(brand?.logo_url ?? "")
  const [open, setOpen] = useState(true)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{brand ? "Edit brand" : "Add brand"}</DialogTitle>
          <DialogDescription>Brand pages live at /brands/{slug}.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Name</Label>
              <Input id="brand-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Bosc" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-slug">Slug</Label>
              <Input id="brand-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="bosc" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-desc">Description</Label>
            <Textarea id="brand-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1.5">
            <ImageUpload
              label="Logo"
              value={logoUrl}
              onChange={setLogoUrl}
              folder="brands"
              bucket="images"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave({ name, slug, description: description || undefined, logo_url: logoUrl || undefined })} disabled={!name.trim() || !slug.trim()}>
            {brand ? "Save changes" : "Add brand"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Maker projects manager
// ---------------------------------------------------------------------------

function MakerProjectsManager() {
  const [projects, setProjects] = useState<MakerProject[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<MakerProject | null>(null)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getAdminMakerProjects()
    if (res.success) setProjects(res.projects as unknown as MakerProject[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (data: { title: string; slug: string; difficulty: string; subtitle?: string; hero_image?: string }) => {
    const res = editing
      ? await updateMakerProject(editing.id, data)
      : await createMakerProject(data)
    setNotice({ ok: res.success, text: res.success ? (editing ? "Project updated" : "Project created") : res.error || "Failed" })
    setEditing(null)
    setCreating(false)
    load()
  }

  const remove = async (project: MakerProject) => {
    await deleteMakerProject(project.id)
    load()
  }

  const toggle = async (project: MakerProject) => {
    await updateMakerProject(project.id, { is_active: !project.is_active })
    load()
  }

  const difficultyColor = (d: string) =>
    d === "beginner" ? "bg-green-100 text-green-700" : d === "intermediate" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Maker Projects</CardTitle>
          <CardDescription>Step-by-step builds shown on the Student &amp; Maker page.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Add project
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {notice && (
          <div className={`mb-3 rounded-md px-3 py-2 text-sm ${notice.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
            {notice.text}
          </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Difficulty</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="font-medium">
                  {project.title}
                  {project.skill_tags && project.skill_tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {project.skill_tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${difficultyColor(project.difficulty)}`}>
                    {project.difficulty}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={project.is_active ? "default" : "outline"}>{project.is_active ? "Active" : "Hidden"}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(project)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggle(project)}>
                      {project.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => remove(project)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {projects.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No maker projects yet.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      {(creating || editing) && (
        <MakerProjectDialog
          project={editing}
          onClose={() => {
            setEditing(null)
            setCreating(false)
          }}
          onSave={save}
        />
      )}
    </Card>
  )
}

function MakerProjectDialog({
  project,
  onClose,
  onSave,
}: {
  project: MakerProject | null
  onClose: () => void
  onSave: (data: { title: string; slug: string; difficulty: string; subtitle?: string; hero_image?: string }) => void
}) {
  const [title, setTitle] = useState(project?.title ?? "")
  const [slug, setSlug] = useState(project?.slug ?? "")
  const [difficulty, setDifficulty] = useState(project?.difficulty ?? "beginner")
  const [subtitle, setSubtitle] = useState(project?.subtitle ?? "")
  const [heroImage, setHeroImage] = useState(project?.hero_image ?? "")
  const [open, setOpen] = useState(true)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{project ? "Edit maker project" : "Add maker project"}</DialogTitle>
          <DialogDescription>Shown as a build card on the Student &amp; Maker page.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="maker-title">Title</Label>
              <Input id="maker-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="LED Lamp" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maker-slug">Slug</Label>
              <Input id="maker-slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="led-lamp" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["beginner", "intermediate", "advanced"].map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maker-subtitle">Subtitle</Label>
            <Input id="maker-subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="A 15-minute intro to soldering" />
          </div>
          <div className="space-y-1.5">
            <ImageUpload label="Hero image" value={heroImage} onChange={setHeroImage} folder="maker" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave({ title, slug, difficulty, subtitle: subtitle || undefined, hero_image: heroImage || undefined })} disabled={!title.trim() || !slug.trim()}>
            {project ? "Save changes" : "Add project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}