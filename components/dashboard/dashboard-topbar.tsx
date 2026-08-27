"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createBrowserClient } from "@/lib/supabase/client"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import {
  faChevronDown,
  faUser,
  faIdCard,
  faReceipt,
  faArrowUpRightFromSquare,
  faRightFromBracket,
} from "@fortawesome/free-solid-svg-icons"

interface DashboardTopbarProps {
  title: string
  subtitle?: string
  roleLabel: string
  leading?: ReactNode
}

function getInitials(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return "U"
  return trimmed
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function DashboardTopbar({ title, subtitle, roleLabel, leading }: DashboardTopbarProps) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createBrowserClient()

  useEffect(() => {
    let active = true

    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user || !active) return

      setEmail(user.email ?? "")

      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single()
      if (!active) return
      setName(profile?.full_name || user.email?.split("@")[0] || "Account")
      setLoading(false)
    }

    load()
    return () => {
      active = false
    }
  }, [supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
  }

  const initials = getInitials(name || email)

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-[var(--rule)] bg-[var(--paper-raised)] px-5 py-4">
      <div className="flex items-center gap-3 min-w-0">
        {leading}
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold text-[var(--ink)] truncate tracking-[-0.02em]">{title}</h1>
          {subtitle && <p className="t-meta text-[var(--ink-3)] mt-0.5">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/" target="_blank" rel="noopener noreferrer">
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">View Site</span>
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-sm border border-[var(--rule)] py-1 pl-1 pr-2.5 hover:bg-[var(--paper-sunk)] transition-colors">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold shrink-0">
                {loading ? "" : initials}
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight">
                <span className="t-label font-semibold text-[var(--ink)]">{loading ? "…" : name}</span>
                <span className="t-meta text-[var(--ink-3)]">{roleLabel}</span>
              </span>
              <FontAwesomeIcon icon={faChevronDown} className="h-3 w-3 text-[var(--ink-3)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="t-label font-semibold text-[var(--ink)]">{name}</span>
                <span className="t-meta text-[var(--ink-3)] truncate">{email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/account" className="flex items-center gap-2">
                <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5 text-muted-foreground" />
                My Account
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/account/profile" className="flex items-center gap-2">
                <FontAwesomeIcon icon={faIdCard} className="h-3.5 w-3.5 text-muted-foreground" />
                Profile Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/account/orders" className="flex items-center gap-2">
                <FontAwesomeIcon icon={faReceipt} className="h-3.5 w-3.5 text-muted-foreground" />
                My Orders &amp; Tracking
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5 text-muted-foreground" />
                View Site
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="flex items-center gap-2 text-[var(--critical)] focus:text-[var(--critical)]"
            >
              <FontAwesomeIcon icon={faRightFromBracket} className="h-3.5 w-3.5" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
