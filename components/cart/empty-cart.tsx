import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ShoppingCart, ArrowRight } from "lucide-react"

export function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-4">
      <div className="h-16 w-16 rounded-lg bg-muted flex items-center justify-center mb-5">
        <ShoppingCart className="h-8 w-8 text-muted-foreground" />
      </div>
      <h2 className="text-xl font-bold tracking-tight mb-2">Your cart is empty</h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-sm">
        You haven&apos;t added any items yet. Browse our collection to find the perfect tech accessories.
      </p>
      <Button asChild>
        <Link href="/products">
          Browse Products <ArrowRight className="ml-1.5 h-4 w-4" />
        </Link>
      </Button>
    </div>
  )
}
