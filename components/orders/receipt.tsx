import { formatNPR } from "@/lib/currency"
import { SITE_NAME, CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/site-config"
import { PrintButton } from "@/components/orders/print-button"

export interface ReceiptLineItem {
  name: string
  quantity: number
  price: number
}

export interface ReceiptGroup {
  heading: string
  status?: string
  trackingNumber?: string | null
  items: ReceiptLineItem[]
}

export interface ReceiptProps {
  variant: "buyer" | "vendor"
  documentTitle: string
  reference: string
  placedAt: string
  billTo: {
    name?: string
    phone?: string
    address?: string
    city?: string
    postalCode?: string
  }
  paymentMethod: string | null
  paymentStatus: string
  deliveryMethod?: string | null
  groups: ReceiptGroup[]
  totals: {
    label: string
    value: number
    strong?: boolean
    muted?: boolean
  }[]
  /** Vendor payout breakdown, shown only on the vendor variant. */
  payout?: {
    label: string
    value: number
    strong?: boolean
  }[]
  storeName?: string
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
}

export function Receipt(props: ReceiptProps) {
  const {
    variant,
    documentTitle,
    reference,
    placedAt,
    billTo,
    paymentMethod,
    paymentStatus,
    deliveryMethod,
    groups,
    totals,
    payout,
    storeName,
  } = props

  return (
    <div className="mx-auto max-w-[46rem] bg-white text-[#111] px-6 py-10 sm:px-10 print:px-0 print:py-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-6 border-b-2 border-[#111] pb-5">
        <div>
          <p className="text-lg font-bold tracking-tight">{storeName || SITE_NAME}</p>
          <p className="mt-1 text-xs text-[#555]">
            {variant === "vendor" ? `Sold on ${SITE_NAME}` : "Genuine tech accessories, delivered across Nepal"}
          </p>
          <p className="mt-0.5 text-xs text-[#555]">
            {CONTACT_EMAIL} · {CONTACT_PHONE}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold uppercase tracking-wider">{documentTitle}</p>
          <p className="mt-1 text-xs text-[#555]">#{reference}</p>
          <p className="text-xs text-[#555]">{fmtDate(placedAt)}</p>
        </div>
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 gap-6 py-5 text-xs">
        <div>
          <p className="mb-1 font-bold uppercase tracking-wider text-[#555]">
            {variant === "vendor" ? "Deliver to" : "Bill to"}
          </p>
          <p className="font-semibold">{billTo.name || "—"}</p>
          {billTo.phone && <p>{billTo.phone}</p>}
          {billTo.address && <p>{billTo.address}</p>}
          {(billTo.city || billTo.postalCode) && (
            <p>
              {billTo.city} {billTo.postalCode}
            </p>
          )}
        </div>
        <div>
          <p className="mb-1 font-bold uppercase tracking-wider text-[#555]">Payment</p>
          <p className="capitalize">{paymentMethod || "N/A"}</p>
          <p className="capitalize text-[#555]">Status: {paymentStatus.replace(/_/g, " ")}</p>
          {deliveryMethod && <p className="capitalize text-[#555]">Delivery: {deliveryMethod.replace(/_/g, " ")}</p>}
        </div>
      </div>

      {/* Line items */}
      {groups.map((group, gi) => (
        <div key={gi} className="mb-4">
          <div className="flex items-center justify-between border-b border-[#ddd] pb-1">
            <p className="text-xs font-bold uppercase tracking-wider">{group.heading}</p>
            {group.status && (
              <p className="text-[11px] capitalize text-[#555]">{group.status.replace(/_/g, " ")}</p>
            )}
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[#555]">
                <th className="py-1.5 font-medium">Item</th>
                <th className="py-1.5 text-center font-medium">Qty</th>
                <th className="py-1.5 text-right font-medium">Unit</th>
                <th className="py-1.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {group.items.map((it, ii) => (
                <tr key={ii} className="border-b border-[#f0f0f0]">
                  <td className="py-1.5 pr-2">{it.name}</td>
                  <td className="py-1.5 text-center">{it.quantity}</td>
                  <td className="py-1.5 text-right tabular-nums">{formatNPR(it.price)}</td>
                  <td className="py-1.5 text-right tabular-nums">{formatNPR(it.price * it.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {group.trackingNumber && (
            <p className="mt-1 text-[11px] text-[#555]">Tracking: {group.trackingNumber}</p>
          )}
        </div>
      ))}

      {/* Totals */}
      <div className="ml-auto mt-6 w-full max-w-[18rem] space-y-1 text-xs">
        {totals.map((t, i) => (
          <div
            key={i}
            className={`flex justify-between ${t.strong ? "border-t border-[#111] pt-1.5 text-sm font-bold" : ""} ${
              t.muted ? "text-[#555]" : ""
            }`}
          >
            <span>{t.label}</span>
            <span className="tabular-nums">{formatNPR(t.value)}</span>
          </div>
        ))}
      </div>

      {/* Vendor payout breakdown */}
      {variant === "vendor" && payout && payout.length > 0 && (
        <div className="ml-auto mt-5 w-full max-w-[18rem] space-y-1 border-t border-[#ddd] pt-3 text-xs">
          <p className="mb-1 font-bold uppercase tracking-wider text-[#555]">Your payout</p>
          {payout.map((p, i) => (
            <div key={i} className={`flex justify-between ${p.strong ? "pt-1 text-sm font-bold" : ""}`}>
              <span>{p.label}</span>
              <span className="tabular-nums">{formatNPR(p.value)}</span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-10 border-t border-[#ddd] pt-4 text-center text-[11px] text-[#888]">
        Thank you for shopping with {SITE_NAME}. This is a computer-generated receipt.
      </p>

      <div className="mt-6 flex justify-center">
        <PrintButton label="Download / Print receipt" />
      </div>
    </div>
  )
}
