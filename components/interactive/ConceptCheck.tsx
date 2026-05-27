'use client'

import { useState } from 'react'

interface Question {
  question: string
  options: string[]
  correct: number
  explanation: string
}

interface Props {
  questions: Question[]
}

export function ConceptCheck({ questions }: Props) {
  const [selected, setSelected] = useState<(number | null)[]>(questions.map(() => null))

  function pick(qIdx: number, oIdx: number) {
    if (selected[qIdx] !== null) return
    setSelected((prev) => {
      const next = [...prev]
      next[qIdx] = oIdx
      return next
    })
  }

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
      <div
        style={{
          padding: '0.875rem 1.25rem',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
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
          Concept Check
        </span>
        <span
          style={{
            fontSize: '0.7rem',
            color: 'var(--muted)',
          }}
        >
          — {questions.length} question{questions.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {questions.map((q, qIdx) => {
          const answer = selected[qIdx]
          const answered = answer !== null

          return (
            <div
              key={qIdx}
              style={{
                marginBottom: qIdx < questions.length - 1 ? '2rem' : 0,
              }}
            >
              <p
                style={{
                  fontFamily: 'Georgia, serif',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  margin: '0 0 0.875rem 0',
                  color: 'var(--text)',
                  lineHeight: 1.5,
                }}
              >
                {qIdx + 1}. {q.question}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {q.options.map((opt, oIdx) => {
                  const isSelected = answer === oIdx
                  const isCorrect = oIdx === q.correct
                  let bg = 'var(--bg)'
                  let border = 'var(--border)'
                  let color = 'var(--text)'

                  if (answered) {
                    if (isCorrect) {
                      bg = '#f0faf5'
                      border = '#22c984'
                      color = '#0F6E56'
                    } else if (isSelected && !isCorrect) {
                      bg = '#fff5f4'
                      border = 'var(--demand)'
                      color = 'var(--demand)'
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      onClick={() => pick(qIdx, oIdx)}
                      disabled={answered}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.625rem',
                        padding: '0.625rem 0.875rem',
                        border: `1px solid ${border}`,
                        borderRadius: 8,
                        background: bg,
                        cursor: answered ? 'default' : 'pointer',
                        textAlign: 'left',
                        transition: 'border-color 0.15s, background 0.15s',
                      }}
                    >
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          border: `1.5px solid ${answered && isCorrect ? '#22c984' : answered && isSelected ? 'var(--demand)' : 'var(--border)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: 1,
                          background: answered && isCorrect ? '#22c984' : answered && isSelected && !isCorrect ? 'var(--demand)' : 'transparent',
                        }}
                      >
                        {answered && isCorrect && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.8 7L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                        {answered && isSelected && !isCorrect && (
                          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                            <path d="M1 1L7 7M7 1L1 7" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                        )}
                      </span>
                      <span style={{ fontSize: '0.875rem', color, lineHeight: 1.5 }}>{opt}</span>
                    </button>
                  )
                })}
              </div>

              {answered && (
                <div
                  style={{
                    marginTop: '0.875rem',
                    padding: '0.75rem 1rem',
                    background: '#f7fbff',
                    border: '1px solid #c3d9f4',
                    borderRadius: 8,
                    fontSize: '0.85rem',
                    color: '#1a3a5c',
                    lineHeight: 1.6,
                  }}
                >
                  <strong>Explanation:</strong> {q.explanation}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
