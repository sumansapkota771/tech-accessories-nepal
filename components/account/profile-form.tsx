"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import type { User } from "@supabase/supabase-js"
import type { Profile } from "@/lib/types"
import { DataAndDeletion } from "@/components/account/danger-zone"

interface ProfileFormProps {
  user: User
  profile: Profile | null
}

export function ProfileForm({ user, profile }: ProfileFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    fullName: profile?.full_name || user.user_metadata?.full_name || "",
    phone: profile?.phone || "",
    address: profile?.address || "",
  })
  const { toast } = useToast()
  const supabase = createClient()

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        email: user.email!,
        full_name: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        updated_at: new Date().toISOString(),
      })

      if (error) throw error

      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      })
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Personal Info Section */}
      <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 sm:p-8">
        <h2 className="t-label font-bold text-[var(--ink)] uppercase tracking-wider mb-6 pb-3 border-b border-[var(--rule)]">
          Personal Information
        </h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="t-label text-[var(--ink)]">Full Name</Label>
              <Input
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                className="h-10 bg-[var(--paper)]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="t-label text-[var(--ink)]">Email Address</Label>
              <Input id="email" value={user.email} disabled className="h-10 bg-[var(--paper-raised)] opacity-70 cursor-not-allowed" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className="t-label text-[var(--ink)]">Phone Number</Label>
            <Input
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="+977 98XXXXXXXX"
              className="h-10 bg-[var(--paper)]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address" className="t-label text-[var(--ink)]">Default Delivery Address</Label>
            <Textarea
              id="address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Street address, apartment, city"
              rows={3}
              className="bg-[var(--paper)] resize-none"
            />
          </div>

          <div className="pt-2">
            <Button type="submit" variant="signal" disabled={isLoading} className="h-10 px-6 font-semibold">
              {isLoading ? "Updating..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>

      {/* Account Info Section */}
      <div className="rounded-sm border border-[var(--rule)] bg-[var(--paper-sunk)] p-6 sm:p-8">
        <h2 className="t-label font-bold text-[var(--ink)] uppercase tracking-wider mb-6 pb-3 border-b border-[var(--rule)]">
          Account Status & Credentials
        </h2>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-sm border border-[var(--rule)] bg-[var(--paper)]">
              <span className="t-meta text-[var(--ink-3)] block mb-1">Account Created</span>
              <p className="font-display font-bold text-sm text-[var(--ink)]">
                {new Date(user.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            <div className="p-4 rounded-sm border border-[var(--rule)] bg-[var(--paper)]">
              <span className="t-meta text-[var(--ink-3)] block mb-1">Email Verification</span>
              <p className="font-display font-bold text-sm text-[var(--ink)] flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${user.email_confirmed_at ? "bg-[var(--brand-green)]" : "bg-[var(--brand-orange)]"}`} />
                {user.email_confirmed_at ? "Verified Account" : "Pending Verification"}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--rule)]">
            <span className="t-label font-bold text-[var(--ink)] block mb-3">Security Actions</span>
            <div className="flex gap-3 flex-wrap">
              <Button variant="outline" size="sm" className="h-9 text-xs" asChild>
                <a href="/auth/forgot-password">Reset Password</a>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <DataAndDeletion />
    </div>
  )
}

