import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getPostLoginPath } from "@/lib/auth-redirect"

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle()
      const redirectPath = getPostLoginPath(profile?.role, [searchParams.get("next")], origin)
      return NextResponse.redirect(`${origin}${redirectPath}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
