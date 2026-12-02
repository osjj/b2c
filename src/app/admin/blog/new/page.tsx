import { FrenchTranslationTabs } from '@/components/admin/french-translation-tabs'
import { BlogForm } from '@/components/admin/blog-form'

export default function NewBlogPostPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New Blog Post</h1>
      <FrenchTranslationTabs kind="blog">
        <BlogForm />
      </FrenchTranslationTabs>
    </div>
  )
}
