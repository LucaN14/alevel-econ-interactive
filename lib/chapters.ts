export interface Chapter {
  section: string
  sectionSlug: string
  order: number
  slug: string
  title: string
  href: string
}

export interface Section {
  title: string
  slug: string
  chapters: Chapter[]
}

export const sections: Section[] = [
  {
    title: '1.1 Introduction to Economics',
    slug: '1-1',
    chapters: [
      {
        section: '1.1 Introduction to Economics',
        sectionSlug: '1-1',
        order: 1,
        slug: '1-economics-as-social-science',
        title: 'Economics as a Social Science',
        href: '/1-1/1-economics-as-social-science',
      },
      {
        section: '1.1 Introduction to Economics',
        sectionSlug: '1-1',
        order: 2,
        slug: '2-positive-normative',
        title: 'Positive & Normative Statements',
        href: '/1-1/2-positive-normative',
      },
      {
        section: '1.1 Introduction to Economics',
        sectionSlug: '1-1',
        order: 3,
        slug: '3-economic-problem',
        title: 'The Economic Problem',
        href: '/1-1/3-economic-problem',
      },
      {
        section: '1.1 Introduction to Economics',
        sectionSlug: '1-1',
        order: 4,
        slug: '4-production-possibility-frontiers',
        title: 'Production Possibility Frontiers',
        href: '/1-1/4-production-possibility-frontiers',
      },
    ],
  },
  {
    title: '1.2 How Markets Work',
    slug: '1-2',
    chapters: [
      {
        section: '1.2 How Markets Work',
        sectionSlug: '1-2',
        order: 1,
        slug: '2-demand',
        title: 'Demand',
        href: '/1-2/2-demand',
      },
      {
        section: '1.2 How Markets Work',
        sectionSlug: '1-2',
        order: 2,
        slug: '3-price-income-cross-elasticities',
        title: 'Price, Income & Cross Elasticities',
        href: '/1-2/3-price-income-cross-elasticities',
      },
      {
        section: '1.2 How Markets Work',
        sectionSlug: '1-2',
        order: 3,
        slug: '4-supply',
        title: 'Supply',
        href: '/1-2/4-supply',
      },
    ],
  },
]

export function getAllChapters(): Chapter[] {
  return sections.flatMap((s) => s.chapters)
}

export function getChapter(sectionSlug: string, chapterSlug: string): Chapter | undefined {
  const section = sections.find((s) => s.slug === sectionSlug)
  return section?.chapters.find((c) => c.slug === chapterSlug)
}

export function getAdjacentChapters(sectionSlug: string, chapterSlug: string) {
  const all = getAllChapters()
  const idx = all.findIndex((c) => c.sectionSlug === sectionSlug && c.slug === chapterSlug)
  return {
    prev: idx > 0 ? all[idx - 1] : null,
    next: idx < all.length - 1 ? all[idx + 1] : null,
  }
}
