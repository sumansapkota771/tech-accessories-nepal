// Transactional email through Resend's HTTP API. Does nothing when
// RESEND_API_KEY / EMAIL_FROM are unset, and never throws: a mail failure must
// not fail the order that triggered it.
import { createServiceClient } from "@/lib/supabase/service"
import { SITE_NAME, SITE_URL } from "@/lib/site-config"

export interface Mail {
  subject: string
  message: string
  /** Site path for the button, e.g. /orders/123 */
  path?: string
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function render({ subject, message, path }: Mail) {
  const button = path
    ? `<p><a href="${escapeHtml(SITE_URL + path)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;text-decoration:none;border-radius:4px">View details</a></p>`
    : ""
  return `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#111">
<h2 style="font-size:18px">${escapeHtml(subject)}</h2>
<p style="line-height:1.6">${escapeHtml(message)}</p>${button}
<p style="color:#666;font-size:12px">${escapeHtml(SITE_NAME)}</p></div>`
}

export async function sendEmail(to: string | null | undefined, mail: Mail): Promise<void> {
  if (!to || !isEmailConfigured()) return
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: mail.subject, html: render(mail) }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error("Email send failed:", res.status)
  } catch (error) {
    console.error("Email send failed:", error)
  }
}

/** Email another user (buyer, seller). Looking up their address needs the service key. */
export async function emailUser(userId: string | null | undefined, mail: Mail): Promise<void> {
  if (!userId || !isEmailConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return
  try {
    const supabase = await createServiceClient()
    const { data } = await supabase.auth.admin.getUserById(userId)
    await sendEmail(data.user?.email, mail)
  } catch (error) {
    console.error("Email lookup failed:", error)
  }
}
