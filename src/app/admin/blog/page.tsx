import { FrenchListActions, FrenchStatusFilter, FrenchRowStatus } from '@/components/admin/french-list-controls'
import { parseFrenchListFilter, parseTranslationLocale, translationLocaleLabels } from '@/lib/admin/french-list-filter'
import Link from 'next/link'
import Image from 'next/image'
import { Plus, Search } from 'lucide-react'
import { getAdminBlogPosts } from '@/actions/admin/blog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Pagination } from '@/components/admin/pagination'
import { formatDate } from '@/lib/utils'
import { BlogPostActions } from './blog-actions'

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; frStatus?: string; lang?: string; status?: string }>
}) {
  const params = await searchParams
  const requestedPage = Number(params.page)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const locale = parseTranslationLocale(params.lang)
  const frStatus = parseFrenchListFilter(params.frStatus)
  const search = params.search || ''
  const statusParam = (params.status || 'all') as 'all' | 'published' | 'draft'

  const { posts, pagination } = await getAdminBlogPosts({
    page,
    search,
    status: statusParam,
    frStatus,
    locale,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Blog Posts</h1>
        <Button asChild>
          <Link href="/admin/blog/new">
            <Plus className="mr-2 h-4 w-4" />
            New Post
          </Link>
        </Button>
      </div>

      <form className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Search posts"
            name="search"
            placeholder="Search posts..."
            defaultValue={search}
            className="pl-10"
          />
        </div>
        <select aria-label="Status" name="status" defaultValue={statusParam || 'all'} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <FrenchStatusFilter value={frStatus} locale={locale} />
        <Button type="submit" variant="outline">Apply filters</Button>
      </form>

      <FrenchListActions kind="blog" locale={locale} eligible={posts.filter(row => row.frStatus).map(row => row.id)}>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Cover</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>{translationLocaleLabels[locale]}状态</TableHead>
                <TableHead>Published</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    No blog posts found
                  </TableCell>
                </TableRow>
              ) : (
                posts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell>
                      {post.coverImage ? (
                        <div className="relative w-16 h-12 rounded overflow-hidden">
                          <Image
                            src={post.coverImage}
                            alt={post.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-12 rounded bg-muted flex items-center justify-center">
                          <span className="text-xs text-muted-foreground">No image</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{post.title}</p>
                        <p className="text-sm text-muted-foreground">/blog/{post.slug}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {post.isPublished ? (
                        <Badge variant="default">Published</Badge>
                      ) : (
                        <Badge variant="outline">Draft</Badge>
                      )}
                    </TableCell>
                    <TableCell><FrenchRowStatus id={post.id} title={post.title} status={post.frStatus} /></TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {post.publishedAt ? formatDate(post.publishedAt) : '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(post.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <BlogPostActions
                        post={{
                          id: post.id,
                          slug: post.slug,
                          title: post.title,
                          isPublished: post.isPublished,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </FrenchListActions>

      <Pagination {...pagination} />
    </div>
  )
}
