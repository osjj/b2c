export const STORE_SOLUTIONS_REGULAR_PAGE_SIZE = 8
export const STORE_SOLUTIONS_FIRST_PAGE_SIZE = STORE_SOLUTIONS_REGULAR_PAGE_SIZE + 1

export function normalizeSolutionsPage(page?: string) {
  const parsed = Number(page)

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1
  }

  return parsed
}

// Blog and the archive share ordered, published cards. A scene or page never
// becomes a database offset or a persistent cache key.
export function getSolutionArchive<T extends { slug: string; usageScenes: string[] }>(
  cards: T[],
  page: number,
  scene?: string,
) {
  const matching = cards.filter(card =>
    card.slug !== 'construction-site-ppe-solution' &&
    card.slug !== 'ppe-safety-equipment-for-mining-quarrying' &&
    (!scene || card.usageScenes.includes(scene)),
  )
  const { skip, take } = getStoreSolutionsPageConfig(page)
  return { solutions: matching.slice(skip, skip + take), total: matching.length }
}

export function getStoreSolutionsPageConfig(page: number) {
  const normalizedPage = Number.isInteger(page) && page > 0 ? page : 1

  if (normalizedPage === 1) {
    return {
      page: 1,
      skip: 0,
      take: STORE_SOLUTIONS_FIRST_PAGE_SIZE,
      showFeatured: true,
      regularStartIndex: 2,
    }
  }

  const skip =
    STORE_SOLUTIONS_FIRST_PAGE_SIZE +
    (normalizedPage - 2) * STORE_SOLUTIONS_REGULAR_PAGE_SIZE

  return {
    page: normalizedPage,
    skip,
    take: STORE_SOLUTIONS_REGULAR_PAGE_SIZE,
    showFeatured: false,
    regularStartIndex: skip + 1,
  }
}

export function getStoreSolutionsTotalPages(total: number) {
  if (total <= 0) {
    return 0
  }

  if (total <= STORE_SOLUTIONS_FIRST_PAGE_SIZE) {
    return 1
  }

  return (
    1 +
    Math.ceil(
      (total - STORE_SOLUTIONS_FIRST_PAGE_SIZE) /
        STORE_SOLUTIONS_REGULAR_PAGE_SIZE
    )
  )
}

export function splitFeaturedSolution<T>(items: T[], page = 1) {
  if (page !== 1) {
    return {
      featuredSolution: undefined,
      regularSolutions: items,
    }
  }

  const [featuredSolution, ...regularSolutions] = items

  return {
    featuredSolution,
    regularSolutions,
  }
}
