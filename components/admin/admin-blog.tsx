"use client"

import { useState, useEffect, useCallback } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BlogList } from "./blog-list"
import { BlogEditor } from "./blog-editor"
import { BlogCategoryManager } from "./blog-category-manager"
import { createClient } from "@/lib/supabase/client"
import type { BlogPost, BlogCategory } from "@/lib/types"
import type { CreateBlogPostInput } from "@/lib/validation"
import {
  createBlogPost,
  updateBlogPost,
  publishBlogPost,
  deleteBlogPost,
  getBlogCategories,
} from "@/lib/actions/blog"

export function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [categories, setCategories] = useState<BlogCategory[]>([])
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null)
  const [activeTab, setActiveTab] = useState("posts")

  const fetchPosts = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("blog_posts")
      .select(`
        *,
        author:blog_authors!blog_posts_author_id_fkey(name, slug, avatar_url),
        categories:blog_post_categories!blog_post_categories_post_id_fkey(
          category:blog_categories!blog_post_categories_category_id_fkey(id, name, slug)
        )
      `)
      .order("created_at", { ascending: false })

    if (data) {
      setPosts(
        data.map((post: Record<string, unknown>) => ({
          ...post,
          author: Array.isArray(post.author) ? post.author[0] : post.author,
          categories: Array.isArray(post.categories)
            ? post.categories.map((c: Record<string, unknown>) =>
                Array.isArray(c.category) ? c.category[0] : c.category
              ).filter(Boolean)
            : [],
        })) as BlogPost[]
      )
    }
  }, [])

  const fetchCategories = useCallback(async () => {
    const result = await getBlogCategories()
    if (result.success) {
      setCategories((result as { success: true; categories: BlogCategory[] }).categories || [])
    }
  }, [])

  useEffect(() => {
    fetchPosts()
    fetchCategories()
  }, [fetchPosts, fetchCategories])

  const handleSave = async (data: CreateBlogPostInput) => {
    if (editingPost) {
      await updateBlogPost(editingPost.id, data)
    } else {
      const result = await createBlogPost(data)
      if (result.success && "postId" in result) {
        const supabase = createClient()
        const { data: newPost } = await supabase
          .from("blog_posts")
          .select("*")
          .eq("id", (result as { postId: string }).postId)
          .single()
        if (newPost) setEditingPost(newPost as BlogPost)
      }
    }
    await fetchPosts()
  }

  const handlePublish = async (postId: string) => {
    await publishBlogPost(postId)
    await fetchPosts()
  }

  const handleSchedule = async (postId: string, date: string) => {
    await updateBlogPost(postId, { scheduled_at: date, status: "scheduled" })
    await fetchPosts()
  }

  const handleAutosave = async (postId: string, data: Partial<BlogPost>) => {
    await updateBlogPost(postId, data)
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>
        <TabsTrigger value="posts">Posts</TabsTrigger>
        <TabsTrigger value="editor">Editor</TabsTrigger>
        <TabsTrigger value="categories">Categories</TabsTrigger>
      </TabsList>

      <TabsContent value="posts" className="mt-4">
        <BlogList
          initialPosts={posts}
          onEditPost={(post: BlogPost) => {
            setEditingPost(post)
            setActiveTab("editor")
          }}
          onNewPost={() => {
            setEditingPost(null)
            setActiveTab("editor")
          }}
        />
      </TabsContent>

      <TabsContent value="editor" className="mt-4">
        <BlogEditor
          post={editingPost || undefined}
          categories={categories}
          onSave={handleSave}
          onPublish={handlePublish}
          onSchedule={handleSchedule}
          onAutosave={handleAutosave}
        />
      </TabsContent>

      <TabsContent value="categories" className="mt-4">
        <BlogCategoryManager
          categories={categories}
          onRefresh={fetchCategories}
        />
      </TabsContent>
    </Tabs>
  )
}
