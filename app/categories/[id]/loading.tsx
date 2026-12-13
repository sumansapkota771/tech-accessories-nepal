import { ShellPageSkeleton, ProductGridSkeleton } from "@/components/ui/page-skeleton"

export default function Loading() {
  return (
    <ShellPageSkeleton>
      <ProductGridSkeleton count={8} />
    </ShellPageSkeleton>
  )
}
