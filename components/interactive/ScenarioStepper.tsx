'use client'

import { useState } from 'react'

interface Step {
  label: string
  description: string
  variable?: string
  value?: string
  held?: string[]
}

interface Props {
  title?: string
  steps: Step[]
}

export function ScenarioStepper({ title, steps }: Props) {
  const [current, setCurrent] = useState(0)
  const step = steps[current]

  return (
    <div
      style={{
        margin: '2.5rem 0',
        border: '1px solid var(--border)',
        borderRadius: 10,
        overflow: 'hidden',
        background: 'var(--surface)',
      }}
    >
      {/* header */}
      <div
        style={{
          padding: '0.875rem 1.25rem',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: 'var(--muted)',
          }}
        >
          {title ?? 'Scenario Explorer'}
        </span>
        <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
          {current + 1} / {steps.length}
        </span>
      </div>

      {/* step tabs */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          overflowX: 'auto',
        }}
      >
        {steps.map((s, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            style={{
              padding: '0.625rem 1rem',
              border: 'none',
              background: i === current ? 'var(--bg)' : 'transparent',
              cursor: 'pointer',
              fontSize: '0.8rem',
              color: i === current ? 'var(--accent)' : 'var(--muted)',
              fontWeight: i === current ? 600 : 400,
              borderBottom: i === current ? '2px solid var(--accent)' : '2px solid transparent',
              whiteSpace: 'nowrap',
              transition: 'color 0.1s',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* content */}
      <div style={{ padding: '1.25rem 1.5rem' }}>
        <p
          style={{
            fontSize: '0.95rem',
            lineHeight: 1.7,
            color: 'var(--text)',
            margin: '0 0 1rem 0',
          }}
        >
          {step.description}
        </p>

        {step.variable && (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div
              style={{
                padding: '0.5rem 0.875rem',
                background: '#fff5f4',
                border: '1px solid #fcd4cd',
                borderRadius: 8,
                fontSize: '0.8rem',
              }}
            >
              <span style={{ color: 'var(--muted)', marginRight: 6 }}>Changed:</span>
              <strong style={{ color: 'var(--accent)' }}>{step.variable}</strong>
              {step.value && <span style={{ color: 'var(--accent)' }}> → {step.value}</span>}
            </div>
            {step.held && step.held.length > 0 && (
              <div
                style={{
                  padding: '0.5rem 0.875rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  fontSize: '0.8rem',
                  color: 'var(--muted)',
                }}
              >
                Held constant: {step.held.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* nav */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0.75rem 1.25rem',
          borderTop: '1px solid var(--border)',
        }}
      >
        <button
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
          style={{
            padding: '0.4rem 0.875rem',
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: 'transparent',
            cursor: current === 0 ? 'not-allowed' : 'pointer',
            fontSize: '0.8rem',
            color: current === 0 ? 'var(--muted)' : 'var(--text)',
            opacity: current === 0 ? 0.4 : 1,
          }}
        >
          ← Previous
        </button>
        <button
          onClick={() => setCurrent((c) => Math.min(steps.length - 1, c + 1))}
          disabled={current === steps.length - 1}
          style={{
            padding: '0.4rem 0.875rem',
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: current === steps.length - 1 ? 'transparent' : 'var(--accent)',
            cursor: current === steps.length - 1 ? 'not-allowed' : 'pointer',
            fontSize: '0.8rem',
            color: current === steps.length - 1 ? 'var(--muted)' : 'white',
            opacity: current === steps.length - 1 ? 0.4 : 1,
          }}
        >
          Next →
        </button>
      </div>
    </div>
  )
}
