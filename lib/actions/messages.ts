"use server"

import { createServerClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { revalidatePath } from "next/cache"

export type ChatRole = "buyer" | "vendor" | "admin"

export interface ChatMessage {
  id: string
  order_id: string
  vendor_id: string
  suborder_id: string | null
  sender_id: string
  sender_role: ChatRole
  body: string
  created_at: string
  read_by_buyer_at: string | null
  read_by_vendor_at: string | null
  sender_name?: string | null
}

export interface ChatThread {
  vendor_id: string
  store_name: string
  suborder_id: string | null
  last_message: string | null
  last_message_at: string | null
  unread_count: number
}

interface SendResult {
  success: boolean
  error?: string
  message?: ChatMessage
}

/**
 * Resolve the caller's role for a given order and, if a vendor, their vendor id.
 * Mirrors the access-check pattern used by getOrderTimeline in lib/actions/orders.ts.
 */
async function resolveChatContext(orderId: string) {
  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { supabase, user: null, role: null as ChatRole | null, vendorId: null as string | null }

  // 1. Admin?
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()
  if (profile?.role === "admin") {
    return { supabase, user, role: "admin" as ChatRole, vendorId: null as string | null }
  }

  // 2. Vendor with a suborder on this order? (a vendor cannot SELECT the parent
  //    order row under RLS, but they *can* read their own suborders.)
  const { data: vendor } = await supabase.from("vendors").select("id").eq("user_id", user.id).maybeSingle()
  if (vendor) {
    const { data: suborder } = await supabase
      .from("suborders")
      .select("id")
      .eq("order_id", orderId)
      .eq("vendor_id", vendor.id)
      .limit(1)
      .maybeSingle()
    if (suborder) {
      return { supabase, user, role: "vendor" as ChatRole, vendorId: vendor.id }
    }
  }

  // 3. Buyer who owns the order? (RLS lets the owner read it; non-owners get null.)
  const { data: order } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle()
  if (order) {
    return { supabase, user, role: "buyer" as ChatRole, vendorId: null as string | null }
  }

  return { supabase, user, role: null as ChatRole | null, vendorId: null as string | null }
}

/**
 * List the vendor threads on an order that the caller can see.
 * Buyer + admin see every vendor; a vendor sees only their own thread.
 */
export async function getOrderThreads(orderId: string): Promise<ChatThread[]> {
  const { supabase, role, vendorId } = await resolveChatContext(orderId)
  if (!role) return []

  let subQuery = supabase
    .from("suborders")
    .select("id, vendor_id, vendors ( store_name )")
    .eq("order_id", orderId)

  if (role === "vendor" && vendorId) {
    subQuery = subQuery.eq("vendor_id", vendorId)
  }

  const { data: suborders } = await subQuery
  if (!suborders || suborders.length === 0) return []

  const { data: messages } = await supabase
    .from("order_messages")
    .select("vendor_id, body, created_at, read_by_buyer_at, read_by_vendor_at, sender_role")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })

  return suborders.map((sub) => {
    const vendorMessages = (messages || []).filter((m) => m.vendor_id === sub.vendor_id)
    const last = vendorMessages[0]
    const unread = vendorMessages.filter((m) => {
      if (role === "buyer") return m.sender_role !== "buyer" && !m.read_by_buyer_at
      if (role === "vendor") return m.sender_role !== "vendor" && !m.read_by_vendor_at
      return false
    }).length

    return {
      vendor_id: sub.vendor_id,
      store_name:
        (sub.vendors as unknown as { store_name: string } | null)?.store_name || "Seller",
      suborder_id: sub.id,
      last_message: last?.body ?? null,
      last_message_at: last?.created_at ?? null,
      unread_count: unread,
    }
  })
}

/**
 * Fetch the message history for one (order, vendor) thread.
 */
export async function getMessages(orderId: string, vendorId: string): Promise<ChatMessage[]> {
  const { supabase, role, vendorId: callerVendorId } = await resolveChatContext(orderId)
  if (!role) return []
  if (role === "vendor" && callerVendorId !== vendorId) return []

  const { data, error } = await supabase
    .from("order_messages")
    .select("*")
    .eq("order_id", orderId)
    .eq("vendor_id", vendorId)
    .order("created_at", { ascending: true })

  if (error) {
    console.error("getMessages failed:", error)
    return []
  }
  if (!data) return []

  return data.map((m) => ({
    id: m.id,
    order_id: m.order_id,
    vendor_id: m.vendor_id,
    suborder_id: m.suborder_id,
    sender_id: m.sender_id,
    sender_role: m.sender_role,
    body: m.body,
    created_at: m.created_at,
    read_by_buyer_at: m.read_by_buyer_at,
    read_by_vendor_at: m.read_by_vendor_at,
    sender_name: null,
  }))
}

/**
 * Send a message into a thread. Role is derived server-side; the client cannot spoof it.
 */
export async function sendMessage(
  orderId: string,
  vendorId: string,
  body: string,
): Promise<SendResult> {
  const trimmed = body.trim()
  if (!trimmed) return { success: false, error: "Message cannot be empty" }
  if (trimmed.length > 4000) return { success: false, error: "Message is too long" }

  const { supabase, user, role, vendorId: callerVendorId } = await resolveChatContext(orderId)
  if (!user || !role) return { success: false, error: "Not authorized for this conversation" }
  if (role === "vendor" && callerVendorId !== vendorId) {
    return { success: false, error: "Not authorized for this conversation" }
  }

  const { data: suborder } = await supabase
    .from("suborders")
    .select("id")
    .eq("order_id", orderId)
    .eq("vendor_id", vendorId)
    .limit(1)
    .maybeSingle()

  const now = new Date().toISOString()
  const { data: inserted, error } = await supabase
    .from("order_messages")
    .insert({
      order_id: orderId,
      vendor_id: vendorId,
      suborder_id: suborder?.id ?? null,
      sender_id: user.id,
      sender_role: role,
      body: trimmed,
      read_by_buyer_at: role === "buyer" ? now : null,
      read_by_vendor_at: role === "vendor" ? now : null,
    })
    .select("*")
    .single()

  if (error || !inserted) {
    console.error("sendMessage insert failed:", error)
    const msg = error?.message || ""
    if (/relation .*order_messages.* does not exist|Could not find the table/i.test(msg)) {
      return {
        success: false,
        error: "Chat is not set up yet — apply the 20260904_order_chat.sql migration to Supabase.",
      }
    }
    if (/row-level security|violates row-level/i.test(msg)) {
      return { success: false, error: "Not authorized to post in this conversation." }
    }
    return { success: false, error: msg ? `Failed to send: ${msg}` : "Failed to send message" }
  }

  // Notify the counterpart(s). Uses the service client because a vendor cannot
  // read the parent order row (and vice versa) under RLS. Non-fatal.
  try {
    const admin = await createServiceClient()
    const recipients: { user_id: string; link: string }[] = []

    if (role === "buyer" || role === "admin") {
      const { data: vendor } = await admin
        .from("vendors")
        .select("user_id")
        .eq("id", vendorId)
        .maybeSingle()
      if (vendor?.user_id) recipients.push({ user_id: vendor.user_id, link: `/vendor` })
    }

    if (role === "vendor" || role === "admin") {
      const { data: order } = await admin
        .from("orders")
        .select("user_id")
        .eq("id", orderId)
        .maybeSingle()
      if (order?.user_id) recipients.push({ user_id: order.user_id, link: `/orders/${orderId}` })
    }

    if (recipients.length > 0) {
      await admin.from("notifications").insert(
        recipients.map((r) => ({
          user_id: r.user_id,
          title: role === "admin" ? "New message from support" : "New order message",
          message: trimmed.slice(0, 140),
          type: "order",
          link: r.link,
        })),
      )
    }
  } catch {
    // notification failure (or missing service key) is non-fatal
  }

  revalidatePath(`/orders/${orderId}`)
  revalidatePath("/vendor")

  return {
    success: true,
    message: {
      id: inserted.id,
      order_id: inserted.order_id,
      vendor_id: inserted.vendor_id,
      suborder_id: inserted.suborder_id,
      sender_id: inserted.sender_id,
      sender_role: inserted.sender_role,
      body: inserted.body,
      created_at: inserted.created_at,
      read_by_buyer_at: inserted.read_by_buyer_at,
      read_by_vendor_at: inserted.read_by_vendor_at,
    },
  }
}

/**
 * Mark every counterpart message in a thread as read by the caller.
 */
export async function markThreadRead(orderId: string, vendorId: string): Promise<{ success: boolean }> {
  const { supabase, role, vendorId: callerVendorId } = await resolveChatContext(orderId)
  if (!role) return { success: false }
  if (role === "vendor" && callerVendorId !== vendorId) return { success: false }

  const column = role === "buyer" ? "read_by_buyer_at" : role === "vendor" ? "read_by_vendor_at" : null
  if (!column) return { success: true } // admin has no read receipts

  await supabase
    .from("order_messages")
    .update({ [column]: new Date().toISOString() })
    .eq("order_id", orderId)
    .eq("vendor_id", vendorId)
    .is(column, null)
    .neq("sender_role", role)

  return { success: true }
}
