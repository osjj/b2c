import { FrenchListActions, FrenchStatusFilter, FrenchRowStatus } from '@/components/admin/french-list-controls'
import { parseFrenchListFilter, parseTranslationLocale, translationLocaleLabels } from '@/lib/admin/french-list-filter'
import Link from 'next/link'
import Image from 'next/image'
import { Plus, Search } from 'lucide-react'
import { listAdminSolutions } from '@/lib/admin/content-lists'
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
import { USAGE_SCENES, formatUsageSceneLabel } from '@/types/solution'
import { SolutionActions } from './solution-actions'

export default async function AdminSolutionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; frStatus?: string; lang?: string; scene?: string }>
}) {
  const params = await searchParams
  const requestedPage = Number(params.page)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const locale = parseTranslationLocale(params.lang)
  const frStatus = parseFrenchListFilter(params.frStatus)
  const search = params.search || ''
  const sceneFilter = params.scene

  const { solutions, pagination } = await listAdminSolutions({
    page,
    search,
    scene: sceneFilter,
    frStatus,
    locale,
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Solutions</h1>
        <Button asChild>
          <Link href="/admin/solutions/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Solution
          </Link>
        </Button>
      </div>

      <form className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            aria-label="Search solutions"
            name="search"
            placeholder="Search solutions..."
            defaultValue={search}
            className="pl-10"
          />
        </div>
        <select aria-label="Usage scene" name="scene" defaultValue={sceneFilter || 'all'} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="all">All Scenes</option>
          {USAGE_SCENES.map(scene => <option key={scene} value={scene}>{formatUsageSceneLabel(scene)}</option>)}
        </select>
        <FrenchStatusFilter value={frStatus} locale={locale} />
        <Button type="submit" variant="outline">Apply filters</Button>
      </form>

      <FrenchListActions kind="solution" locale={locale} eligible={solutions.filter(row => row.frStatus).map(row => row.id)}>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Image</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Usage Scenes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>{translationLocaleLabels[locale]}状态</TableHead>
                <TableHead>Order</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {solutions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                    No solutions found
                  </TableCell>
                </TableRow>
              ) : (
                solutions.map((solution) => (
                  <TableRow key={solution.id}>
                    <TableCell>
                      {solution.coverImage ? (
                        <div className="relative w-16 h-12 rounded overflow-hidden">
                          <Image
                            src={solution.coverImage}
                            alt={solution.title}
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
                        <p className="font-medium">{solution.title}</p>
                        <p className="text-sm text-muted-foreground">/{solution.slug}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {solution.usageScenes.slice(0, 2).map((scene) => (
                          <Badge key={scene} variant="secondary">
                            {formatUsageSceneLabel(scene as typeof USAGE_SCENES[number])}
                          </Badge>
                        ))}
                        {solution.usageScenes.length > 2 && (
                          <Badge variant="outline">+{solution.usageScenes.length - 2}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {solution.isActive ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="outline">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell><FrenchRowStatus id={solution.id} title={solution.title} status={solution.frStatus} /></TableCell>
                    <TableCell>{solution.sortOrder}</TableCell>
                    <TableCell className="text-right">
                      <SolutionActions solution={solution} />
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
