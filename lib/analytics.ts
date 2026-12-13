// Google Analytics 4 events. A no-op until NEXT_PUBLIC_GA_ID is set and the
// visitor has accepted analytics cookies (only then is gtag loaded).

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window !== "undefined") window.gtag?.("event", event, params)
}
