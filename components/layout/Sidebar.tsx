'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { sections } from '@/lib/chapters'

export default function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  function toggleSection(slug: string) {
    setCollapsed((prev) => ({ ...prev, [slug]: !prev[slug] }))
  }

  return (
    <aside
      style={{
        width: 220,
        minWidth: 220,
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflowY: 'auto',
        padding: '1.5rem 0',
        flexShrink: 0,
      }}
    >
      <Link
        href="/1-1/1-economics-as-social-science"
        style={{ display: 'block', padding: '0 1.25rem 1.25rem', textDecoration: 'none' }}
      >
        <span
          style={{
            fontFamily: 'Georgia, serif',
            fontWeight: 600,
            fontSize: '1rem',
            letterSpacing: '-0.02em',
            color: 'var(--text)',
          }}
        >
          A Level Economics
        </span>
        <span
          style={{
            display: 'block',
            fontSize: '0.7rem',
            color: 'var(--muted)',
            marginTop: 2,
            fontWeight: 400,
          }}
        >
          Interactive Textbook
        </span>
      </Link>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
        {sections.map((section) => {
          const isCollapsed = collapsed[section.slug]
          return (
            <div key={section.slug}>
              <button
                onClick={() => toggleSection(section.slug)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  padding: '0.4rem 1.25rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: 'var(--muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {section.title}
                </span>
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  style={{
                    transform: isCollapsed ? 'rotate(-90deg)' : 'rotate(0)',
                    transition: 'transform 0.15s',
                    flexShrink: 0,
                    color: 'var(--muted)',
                  }}
                >
                  <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                </svg>
              </button>

              {!isCollapsed && (
                <ul style={{ listStyle: 'none', margin: 0, padding: '0.25rem 0 0.75rem 0' }}>
                  {section.chapters.map((ch) => {
                    const isActive = pathname === ch.href
                    return (
                      <li key={ch.slug}>
                        <Link
                          href={ch.href}
                          style={{
                            display: 'block',
                            padding: '0.45rem 1.25rem 0.45rem 1.25rem',
                            textDecoration: 'none',
                            fontSize: '0.825rem',
                            color: isActive ? 'var(--accent)' : 'var(--text)',
                            fontWeight: isActive ? 500 : 400,
                            borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
                            marginLeft: 0,
                            transition: 'color 0.1s, border-color 0.1s',
                            lineHeight: 1.4,
                          }}
                        >
                          <span style={{ color: 'var(--muted)', fontSize: '0.7rem', display: 'block', marginBottom: 1 }}>
                            {section.slug.replace('-', '.')}.{ch.order}
                          </span>
                          {ch.title}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </aside>
  )
}
