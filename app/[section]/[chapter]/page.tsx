import { notFound } from 'next/navigation'
import { getAdjacentChapters } from '@/lib/chapters'
import ChapterNav from '@/components/layout/ChapterNav'

interface Props {
  params: { section: string; chapter: string }
}

export default async function ChapterPage({ params }: Props) {
  const { section, chapter } = params

  let MDXContent: React.ComponentType
  try {
    const mod = await import(`@/content/${section}/${chapter}.mdx`)
    MDXContent = mod.default
  } catch {
    notFound()
  }

  const { prev, next } = getAdjacentChapters(section, chapter)

  return (
    <div
      style={{
        maxWidth: 860,
        margin: '0 auto',
        padding: '3rem 2rem 4rem',
      }}
    >
      <article className="prose">
        <MDXContent />
      </article>
      <ChapterNav prev={prev} next={next} />
    </div>
  )
}

export function generateStaticParams() {
  return [
    { section: '1-1', chapter: '1-economics-as-social-science' },
    { section: '1-1', chapter: '2-positive-normative' },
    { section: '1-1', chapter: '3-economic-problem' },
    { section: '1-1', chapter: '4-production-possibility-frontiers' },
    { section: '1-2', chapter: '2-demand' },
    { section: '1-2', chapter: '3-price-income-cross-elasticities' },
    { section: '1-2', chapter: '4-supply' },
  ]
}
