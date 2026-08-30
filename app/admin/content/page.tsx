import { getAuthUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { AdminContent } from "@/components/admin/admin-content"

export default async function AdminContentPage() {
  const user = await getAuthUser()

  if (!user) {
    redirect("/auth/login?redirect=/admin/content")
  }

  if (user.role !== "admin") {
    redirect("/")
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <AdminContent />
    </div>
  )
}

