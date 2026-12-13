// Where to send someone after they sign in.

const LAST_PAGE_KEY = "last-page-before-login"

const DASHBOARDS: Record<string, string> = {
  admin: "/admin",
  vendor: "/vendor",
}

/** Remember the page being viewed, ignoring the auth screens themselves. */
export function rememberPage(path: string) {
  if (path === "/auth" || path.startsWith("/auth/")) return
  try {
    window.sessionStorage.setItem(LAST_PAGE_KEY, path)
  } catch {
    // Storage can be blocked; login then falls back to the home page.
  }
}

export function lastPage(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_PAGE_KEY)
  } catch {
    return null
  }
}

/** Only allow paths on this site, so `?redirect=` cannot send people elsewhere. */
function isInternalPath(path: string | null, origin: string): path is string {
  if (!path?.startsWith("/")) return false
  return new URL(path, origin).origin === origin
}

/**
 * Admins and vendors go to their dashboard. Everyone else goes to the first
 * usable path in `candidates`, or the home page.
 */
export function getPostLoginPath(
  role: string | null | undefined,
  candidates: (string | null)[],
  origin: string,
): string {
  if (role && Object.hasOwn(DASHBOARDS, role)) return DASHBOARDS[role]
  return candidates.find((path): path is string => isInternalPath(path, origin)) ?? "/"
}
