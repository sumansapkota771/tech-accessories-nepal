import { NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import { DOCUMENTS_BUCKET, documentPath } from "@/lib/documents"

export const dynamic = "force-dynamic"

/**
 * Redirect to a one-minute signed URL. Storage row-level security decides who
 * may read the file: the seller who uploaded it, or an admin.
 */
export async function GET(req: Request) {
  const file = new URL(req.url).searchParams.get("file")
  const path = file ? documentPath(file) : null
  if (!path) return new NextResponse("Not found", { status: 404 })

  const supabase = await createServerClient()
  const { data } = await supabase.storage.from(DOCUMENTS_BUCKET).createSignedUrl(path, 60)
  if (!data) return new NextResponse("Not found", { status: 404 })

  return NextResponse.redirect(data.signedUrl)
}
