"use client"

import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { DashboardTopbar } from "@/components/dashboard/dashboard-topbar"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faBars } from "@fortawesome/free-solid-svg-icons"
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"

export interface DashboardNavItem {
  value: string
  label: string
  icon: IconDefinition
  /** Optional count badge (e.g. pending QC items). Falsy/0 hides it. */
  badge?: number
}

interface DashboardShellProps {
  sidebarHeader: ReactNode
  navItems: readonly DashboardNavItem[]
  activeTab: string
  onTabChange: (value: string) => void
  topbarTitle: string
  topbarSubtitle?: string
  roleLabel: string
  children: ReactNode
}

export function DashboardShell({
  sidebarHeader,
  navItems,
  activeTab,
  onTabChange,
  topbarTitle,
  topbarSubtitle,
  roleLabel,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const renderNav = (onNavigate?: () => void) => (
    <ul className="flex flex-col gap-0.5 p-2">
      {navItems.map((item) => (
        <li key={item.value}>
          <button
            type="button"
            onClick={() => {
              onTabChange(item.value)
              onNavigate?.()
            }}
            className={cn(
              "flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap",
              activeTab === item.value
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--ink-2)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)] border border-transparent hover:border-[var(--rule)]",
            )}
          >
            <FontAwesomeIcon icon={item.icon} className="h-3.5 w-3.5 shrink-0" fixedWidth />
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge ? (
              <span
                className={cn(
                  "ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-bold tabular-nums",
                  activeTab === item.value
                    ? "bg-[var(--paper)] text-[var(--ink)]"
                    : "bg-[var(--signal)] text-white",
                )}
              >
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      {/* Fixed, full-height sidebar (desktop) */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-60 border-r border-[var(--rule)] bg-[var(--paper-sunk)] overflow-y-auto z-30">
        <div className="border-b border-[var(--rule)] shrink-0">{sidebarHeader}</div>
        {renderNav()}
      </aside>

      {/* Main content, offset by sidebar width on desktop */}
      <div className="md:pl-60">
        <div className="px-4 py-5 md:px-6 space-y-6">
          <DashboardTopbar
            title={topbarTitle}
            subtitle={topbarSubtitle}
            roleLabel={roleLabel}
            leading={
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="md:hidden shrink-0 h-9 w-9">
                    <FontAwesomeIcon icon={faBars} className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-64 p-0 flex flex-col bg-[var(--paper-sunk)] border-r border-[var(--rule)]">
                  <div className="border-b border-[var(--rule)] shrink-0">{sidebarHeader}</div>
                  <div className="flex-1 overflow-y-auto">{renderNav(() => setMobileOpen(false))}</div>
                </SheetContent>
              </Sheet>
            }
          />
          {children}
        </div>
      </div>
    </div>
  )
}
