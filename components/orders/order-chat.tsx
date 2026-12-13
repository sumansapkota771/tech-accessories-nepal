"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { Send, MessageCircle, Loader2 } from "lucide-react"
import { createBrowserClient } from "@/lib/supabase/client"
import {
  getMessages,
  sendMessage,
  markThreadRead,
  type ChatMessage,
  type ChatRole,
  type ChatThread,
} from "@/lib/actions/messages"
import { useToast } from "@/hooks/use-toast"

interface OrderChatProps {
  orderId: string
  role: ChatRole
  threads: ChatThread[]
  /** Restrict the chat to a single vendor thread (vendor dashboard use). */
  lockedVendorId?: string
  className?: string
}

const ROLE_LABEL: Record<ChatRole, string> = {
  buyer: "Customer",
  vendor: "Seller",
  admin: "Support",
}

export function OrderChat({ orderId, role, threads, lockedVendorId, className }: OrderChatProps) {
  const visibleThreads = useMemo(
    () => (lockedVendorId ? threads.filter((t) => t.vendor_id === lockedVendorId) : threads),
    [threads, lockedVendorId],
  )

  const [activeVendorId, setActiveVendorId] = useState<string | null>(
    lockedVendorId ?? visibleThreads[0]?.vendor_id ?? null,
  )
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  const supabase = useMemo(() => createBrowserClient(), [])

  const activeThread = visibleThreads.find((t) => t.vendor_id === activeVendorId) ?? null

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    })
  }, [])

  const loadMessages = useCallback(
    async (vendorId: string) => {
      setLoading(true)
      try {
        const data = await getMessages(orderId, vendorId)
        setMessages(data)
        scrollToBottom()
        void markThreadRead(orderId, vendorId)
      } finally {
        setLoading(false)
      }
    },
    [orderId, scrollToBottom],
  )

  useEffect(() => {
    if (activeVendorId) void loadMessages(activeVendorId)
  }, [activeVendorId, loadMessages])

  // Realtime subscription for the active thread
  useEffect(() => {
    if (!activeVendorId) return
    const channel = supabase
      .channel(`order-messages:${orderId}:${activeVendorId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_messages",
          filter: `order_id=eq.${orderId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const row = payload.new as unknown as ChatMessage
          if (row.vendor_id !== activeVendorId) return
          setMessages((prev) => {
            // Already have the real row.
            if (prev.some((m) => m.id === row.id)) return prev
            // This is the realtime echo of a message we just sent optimistically —
            // swap the optimistic placeholder for the real row instead of appending.
            const optiIdx = prev.findIndex(
              (m) =>
                m.id.startsWith("optimistic-") &&
                m.body === row.body &&
                m.sender_role === row.sender_role,
            )
            if (optiIdx !== -1) {
              const next = [...prev]
              next[optiIdx] = row
              return next
            }
            return [...prev, row]
          })
          scrollToBottom()
          void markThreadRead(orderId, activeVendorId)
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [orderId, activeVendorId, supabase, scrollToBottom])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || !activeVendorId || sending) return

    setSending(true)
    setDraft("")

    // Optimistic
    const optimistic: ChatMessage = {
      id: `optimistic-${Date.now()}`,
      order_id: orderId,
      vendor_id: activeVendorId,
      suborder_id: null,
      sender_id: "me",
      sender_role: role,
      body,
      created_at: new Date().toISOString(),
      read_by_buyer_at: null,
      read_by_vendor_at: null,
    }
    setMessages((prev) => [...prev, optimistic])
    scrollToBottom()

    try {
      const result = await sendMessage(orderId, activeVendorId, body)
      if (!result.success || !result.message) {
        throw new Error(result.error || "Failed to send")
      }
      const real = result.message
      setMessages((prev) => {
        const withoutOpti = prev.filter((m) => m.id !== optimistic.id)
        // Realtime may have already inserted the real row while we awaited.
        if (withoutOpti.some((m) => m.id === real.id)) return withoutOpti
        return [...withoutOpti, real]
      })
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id))
      setDraft(body)
      toast({
        title: "Message not sent",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  if (visibleThreads.length === 0) {
    return (
      <div className={`rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 text-center ${className ?? ""}`}>
        <MessageCircle className="mx-auto h-5 w-5 text-[var(--ink-3)]" strokeWidth={1.5} />
        <p className="t-meta text-[var(--ink-3)] mt-2">No seller conversations for this order.</p>
      </div>
    )
  }

  return (
    <div className={`rounded-sm border border-[var(--rule)] bg-[var(--paper-raised)] overflow-hidden ${className ?? ""}`}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--rule)] bg-[var(--paper-sunk)]">
        <MessageCircle className="h-4 w-4 text-[var(--signal)]" strokeWidth={1.75} />
        <span className="t-label font-semibold text-[var(--ink)]">
          {role === "admin"
            ? "Order conversation (Support view)"
            : role === "vendor"
              ? "Message the customer"
              : "Message the seller"}
        </span>
      </div>

      {/* Thread switcher — only when more than one vendor */}
      {visibleThreads.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto px-3 py-2 border-b border-[var(--rule)] scrollbar-none" style={{ scrollbarWidth: "none" }}>
          {visibleThreads.map((t) => (
            <button
              key={t.vendor_id}
              type="button"
              onClick={() => setActiveVendorId(t.vendor_id)}
              className={`shrink-0 rounded-sm border px-3 py-1.5 t-meta font-semibold whitespace-nowrap transition-colors ${
                t.vendor_id === activeVendorId
                  ? "bg-[var(--signal-wash)] border-[var(--signal)]/30 text-[var(--signal-ink)]"
                  : "border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--rule-strong)]"
              }`}
            >
              {t.store_name}
              {t.unread_count > 0 && (
                <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--signal)] px-1 text-[10px] font-bold text-white">
                  {t.unread_count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="h-[22rem] overflow-y-auto px-4 py-4 space-y-3 bg-[var(--paper)]">
        {loading ? (
          <div className="space-y-3">
            {[60, 40, 75].map((w, i) => (
              <div
                key={i}
                className={`h-9 rounded-sm bg-[var(--paper-sunk)] animate-pulse ${i % 2 ? "ml-auto" : ""}`}
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <p className="t-meta text-[var(--ink-3)] text-center py-8">
            No messages yet. {role === "buyer" ? "Ask the seller about your order." : "Start the conversation."}
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_role === role
            return (
              <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] rounded-sm border px-3 py-2 t-label ${
                    mine
                      ? "bg-[var(--signal-wash)] border-[var(--signal)]/25 text-[var(--ink)]"
                      : m.sender_role === "admin"
                        ? "bg-[var(--caution)]/10 border-[var(--caution)]/30 text-[var(--ink)]"
                        : "bg-[var(--paper-raised)] border-[var(--rule)] text-[var(--ink)]"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                </div>
                <span className="t-meta text-[var(--ink-3)] mt-1 px-1">
                  {mine ? "" : `${ROLE_LABEL[m.sender_role]} · `}
                  {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                </span>
              </div>
            )
          })
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="flex items-end gap-2 border-t border-[var(--rule)] p-3 bg-[var(--paper-sunk)]">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              void handleSend(e as unknown as React.FormEvent)
            }
          }}
          rows={1}
          placeholder={activeThread ? `Message ${activeThread.store_name}…` : "Type a message…"}
          className="flex-1 resize-none rounded-sm border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 t-label text-[var(--ink)] placeholder:text-[var(--ink-3)] focus:outline-none focus:border-[var(--signal)] max-h-32"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-sm bg-[var(--signal)] text-white disabled:opacity-40 transition-opacity"
          aria-label="Send message"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  )
}
