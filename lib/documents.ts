// Seller identity documents live in the private "documents" bucket. The database
// stores the object path; older rows may hold a full public URL.

export const DOCUMENTS_BUCKET = "documents"

export function documentPath(stored: string): string | null {
  const marker = `/storage/v1/object/public/${DOCUMENTS_BUCKET}/`
  if (/^https?:\/\//i.test(stored)) {
    const at = stored.indexOf(marker)
    return at === -1 ? null : decodeURIComponent(stored.slice(at + marker.length).split("?")[0])
  }
  return stored.includes("..") ? null : stored
}

/** Link that checks who is asking before handing out a short-lived URL. */
export function documentHref(stored: string): string {
  return `/api/documents?file=${encodeURIComponent(stored)}`
}
