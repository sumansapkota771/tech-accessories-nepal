import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  const redirectToLogin = () => {
    const url = request.nextUrl.clone()
    url.pathname = "/auth/login"
    url.search = ""
    url.searchParams.set("redirect", pathname + request.nextUrl.search)
    return NextResponse.redirect(url)
  }

  // Protect admin routes — require auth + admin role
  // Exception: /admin/setup is the bootstrap page reachable before any admin exists
  const isAdminSetup = pathname === "/admin/setup" || pathname.startsWith("/admin/setup/")
  if (pathname.startsWith("/admin") && !isAdminSetup) {
    if (!user) {
      return redirectToLogin()
    }

    // Check admin role via profiles table
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profile?.role !== "admin") {
      const url = request.nextUrl.clone()
      url.pathname = "/"
      return NextResponse.redirect(url)
    }
  }

  // Protect vendor dashboard routes — require auth + vendor role
  // Exception: /vendor/onboarding is accessible to any authenticated user
  if (pathname.startsWith("/vendor")) {
    if (!user) {
      return redirectToLogin()
    }

    const isOnboarding = pathname === "/vendor/onboarding" || pathname.startsWith("/vendor/onboarding/")

    if (!isOnboarding) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single()

      // Admins may view vendor-scoped pages (e.g. seller receipts) for support.
      if (profile?.role !== "vendor" && profile?.role !== "admin") {
        const url = request.nextUrl.clone()
        url.pathname = "/"
        return NextResponse.redirect(url)
      }
    }
  }

  // Protect account routes — require auth
  if (pathname.startsWith("/account")) {
    if (!user) {
      return redirectToLogin()
    }
  }

  // Protect checkout — require auth
  if (pathname.startsWith("/checkout")) {
    if (!user) {
      return redirectToLogin()
    }
  }

  return supabaseResponse
}
