'use client'

import { useState } from 'react'

const DEMAND_COLOR = '#C84B31'

interface Statement {
  text: string
  answer: 'positive' | 'normative'
  explanation: string
}

const STATEMENTS: Statement[] = [
  {
    text: 'The unemployment rate in the UK was 4.2% in 2023.',
    answer: 'positive',
    explanation: 'This is an objective, measurable fact that can be verified with data — a positive statement.',
  },
  {
    text: 'The government should raise the minimum wage to reduce poverty.',
    answer: 'normative',
    explanation: '"Should" signals a value judgement about what is desirable — this is a normative statement.',
  },
  {
    text: 'Cutting income tax will increase disposable income for workers.',
    answer: 'positive',
    explanation: 'This is a testable prediction about cause and effect — positive economics.',
  },
  {
    text: 'It is unfair that top earners pay the same percentage of income as low earners.',
    answer: 'normative',
    explanation: '"Unfair" is a value judgement about equity — this is normative, not a testable claim.',
  },
  {
    text: 'A 10% rise in price leads to a 15% fall in quantity demanded.',
    answer: 'positive',
    explanation: 'This states an empirical relationship between two variables — a positive statement.',
  },
  {
    text: 'Healthcare should be free at the point of use for everyone.',
    answer: 'normative',
    explanation: 'This expresses an opinion about how healthcare ought to be organised — a normative statement.',
  },
]

export function PositiveNormativeClassifier() {
  const [answers, setAnswers] = useState<Record<number, 'positive' | 'normative'>>({})

  function classify(idx: number, choice: 'positive' | 'normative') {
    if (answers[idx] !== undefined) return
    setAnswers((prev) => ({ ...prev, [idx]: choice }))
  }

  const correct = Object.entries(answers).filter(([i, a]) => STATEMENTS[parseInt(i)].answer === a).length
  const total = Object.keys(answers).length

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
      <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
          Statement Classifier
        </span>
        {total > 0 && (
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            {correct}/{total} correct
          </span>
        )}
      </div>

      <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <p style={{ fontSize: '0.83rem', color: 'var(--muted)', margin: 0, lineHeight: 1.6 }}>
          For each statement, decide whether it is a <strong style={{ color: 'var(--supply)' }}>positive</strong> statement (objective, testable) or a <strong style={{ color: 'var(--demand)' }}>normative</strong> statement (based on a value judgement).
        </p>

        {STATEMENTS.map((s, i) => {
          const selected = answers[i]
          const isAnswered = selected !== undefined
          const isCorrect = selected === s.answer

          return (
            <div
              key={i}
              style={{
                border: '1px solid',
                borderColor: isAnswered ? (isCorrect ? '#22c984' : DEMAND_COLOR) : 'var(--border)',
                borderRadius: 8,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '0.75rem 1rem', background: isAnswered ? (isCorrect ? '#f0faf5' : '#fff5f4') : 'var(--bg)' }}>
                <p style={{ margin: '0 0 0.625rem 0', fontSize: '0.9rem', fontFamily: 'Georgia, serif', lineHeight: 1.5 }}>
                  &ldquo;{s.text}&rdquo;
                </p>
                {!isAnswered ? (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => classify(i, 'positive')}
                      style={{
                        padding: '0.35rem 0.875rem',
                        border: '1px solid var(--supply)',
                        borderRadius: 6,
                        background: 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        color: 'var(--supply)',
                        fontWeight: 500,
                      }}
                    >
                      Positive
                    </button>
                    <button
                      onClick={() => classify(i, 'normative')}
                      style={{
                        padding: '0.35rem 0.875rem',
                        border: '1px solid var(--demand)',
                        borderRadius: 6,
                        background: 'transparent',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        color: 'var(--demand)',
                        fontWeight: 500,
                      }}
                    >
                      Normative
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: isCorrect ? '#0F6E56' : DEMAND_COLOR,
                        padding: '0.2rem 0.6rem',
                        background: isCorrect ? '#e8faf3' : '#fff0ee',
                        borderRadius: 4,
                      }}
                    >
                      {isCorrect ? '✓ Correct' : '✗ Incorrect'} — {s.answer.charAt(0).toUpperCase() + s.answer.slice(1)}
                    </span>
                  </div>
                )}
              </div>
              {isAnswered && (
                <div style={{ padding: '0.625rem 1rem', background: '#f7fbff', borderTop: '1px solid #c3d9f4', fontSize: '0.82rem', color: '#1a3a5c', lineHeight: 1.6 }}>
                  {s.explanation}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
