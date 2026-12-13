/**
 * Messages raised deliberately by our database functions (SQLSTATE P0001) are
 * written for the user. Anything else is an internal error and is not shown.
 */
export function rpcMessage(error: { code?: string; message: string } | null, fallback: string): string {
  if (error?.code === "P0001") return error.message.replace(/^Rate limit: /, "")
  if (error) console.error(fallback, error)
  return fallback
}
