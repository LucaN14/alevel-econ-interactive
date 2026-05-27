'use client'

import Link from 'next/link'
import { Chapter } from '@/lib/chapters'

interface Props {
  prev: Chapter | null
  next: Chapter | null
}

export default function ChapterNav({ prev, next }: Props) {
  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'stretch',
        gap: '1rem',
        marginTop: '3rem',
        paddingTop: '2rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ flex: 1 }}>
        {prev && (
          <Link
            href={prev.href}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: '0.875rem 1rem',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              textDecoration: 'none',
              transition: 'border-color 0.15s',
            }}
          >
            <span style={{ fontSize: '0.7rem', color: 'var(--muted)', fontWeight: 500 }}>← Previous</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--text)', fontWeight: 500 }}>{prev.title}</span>
          </Link>
        )}
      </div>
      <div style={{ flex: 1 }}>
        {next && (
          <Link
            href={next.href}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: 4,
              padding: '0.875rem 1rem',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              textDecoration: 'none',
              transition: 'border-color 0.15s',
            }}
          >
            <span style={{ fontSize: '0.7rem', color: 'var(--muted)', fontWeight: 500 }}>Next →</span>
            <span style={{ fontSize: '0.875rem', color: 'var(--text)', fontWeight: 500 }}>{next.title}</span>
          </Link>
        )}
      </div>
    </nav>
  )
}
