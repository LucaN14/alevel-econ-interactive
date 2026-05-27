'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PAD = { top: 28, right: 44, bottom: 52, left: 68 }
const DEMAND_COLOR = '#C84B31'
const SUPPLY_COLOR = '#2563A8'

interface Scenario {
  label: string
  description: string
  shift: number
}

const SCENARIOS: Scenario[] = [
  { label: 'Reset', description: 'Return to the original demand curve.', shift: 0 },
  { label: 'Income rises (normal good)', description: 'As income rises, consumers can afford more — demand for normal goods shifts right.', shift: 20 },
  { label: 'Income falls (normal good)', description: 'A fall in income reduces purchasing power — demand shifts left.', shift: -20 },
  { label: 'Substitute price rises', description: 'If a substitute becomes more expensive, this good is relatively cheaper — demand shifts right.', shift: 16 },
  { label: 'Complement price rises', description: 'If a complement good becomes more expensive, demand for this good falls — shifts left.', shift: -14 },
  { label: 'Tastes improve', description: 'A positive shift in consumer preferences — advertising, trends, health recommendations — shifts demand right.', shift: 18 },
  { label: 'Population grows', description: 'More potential consumers in the market shifts demand right.', shift: 22 },
  { label: 'Expectations: price to rise', description: 'Consumers expecting higher future prices buy now — current demand shifts right.', shift: 14 },
]

function ease(p: number) {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
}

export function DemandGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const dimRef = useRef({ CW: 0, CH: 0, GW: 0, GH: 0 })
  const animRef = useRef<number | null>(null)
  const shiftRef = useRef(0)
  const ghostShiftRef = useRef<number | null>(null)

  const [activeIdx, setActiveIdx] = useState(0)
  const [desc, setDesc] = useState(SCENARIOS[0].description)

  function getDims() {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const rect = container.getBoundingClientRect()
    const CW = rect.width
    const CH = Math.max(280, Math.min(CW * 0.7, 400))
    const dpr = window.devicePixelRatio || 1
    canvas.width = CW * dpr
    canvas.height = CH * dpr
    canvas.style.width = CW + 'px'
    canvas.style.height = CH + 'px'
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    dimRef.current = { CW, CH, GW: CW - PAD.left - PAD.right, GH: CH - PAD.top - PAD.bottom }
  }

  function px(v: number) { return PAD.left + (v / 100) * dimRef.current.GW }
  function py(v: number) { return PAD.top + (1 - v / 100) * dimRef.current.GH }

  function demandPt(q: number, shift: number) {
    return { x: px(q), y: py(90 - q + shift) }
  }
  function supplyPt(q: number) {
    return { x: px(q), y: py(10 + q) }
  }
  function equilibrium(shift: number) {
    const Q = (80 + shift) / 2
    const P = 90 - Q + shift
    return { Q, P }
  }

  function drawAxes(ctx: CanvasRenderingContext2D) {
    const { GW, GH } = dimRef.current
    ctx.save()
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1.5
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.moveTo(PAD.left, PAD.top)
    ctx.lineTo(PAD.left, PAD.top + GH + 10)
    ctx.moveTo(PAD.left - 10, PAD.top + GH)
    ctx.lineTo(PAD.left + GW, PAD.top + GH)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(PAD.left - 4, PAD.top + 4)
    ctx.lineTo(PAD.left, PAD.top)
    ctx.lineTo(PAD.left + 4, PAD.top + 4)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(PAD.left + GW - 4, PAD.top + GH - 4)
    ctx.lineTo(PAD.left + GW, PAD.top + GH)
    ctx.lineTo(PAD.left + GW - 4, PAD.top + GH + 4)
    ctx.stroke()
    ctx.font = '11px Georgia, serif'
    ctx.fillStyle = '#8C8680'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.fillText('0', PAD.left - 6, PAD.top + GH + 4)
    ctx.font = '12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText('Quantity', PAD.left + GW / 2, PAD.top + GH + 44)
    ctx.save()
    ctx.translate(14, PAD.top + GH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText('Price', 0, 0)
    ctx.restore()
    ctx.restore()
  }

  function drawCurve(ctx: CanvasRenderingContext2D, shift: number, alpha: number, dashed: boolean) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = DEMAND_COLOR
    ctx.lineWidth = 2.5
    ctx.setLineDash(dashed ? [6, 4] : [])
    ctx.beginPath()
    for (let q = 0; q <= 100; q += 2) {
      const pt = demandPt(q, shift)
      if (q === 0) ctx.moveTo(pt.x, pt.y)
      else ctx.lineTo(pt.x, pt.y)
    }
    ctx.stroke()
    ctx.restore()
  }

  function drawSupply(ctx: CanvasRenderingContext2D) {
    ctx.save()
    ctx.strokeStyle = SUPPLY_COLOR
    ctx.lineWidth = 2.5
    ctx.setLineDash([])
    ctx.beginPath()
    for (let q = 0; q <= 100; q += 2) {
      const pt = supplyPt(q)
      if (q === 0) ctx.moveTo(pt.x, pt.y)
      else ctx.lineTo(pt.x, pt.y)
    }
    ctx.stroke()
    ctx.font = 'bold 13px Georgia, serif'
    ctx.fillStyle = SUPPLY_COLOR
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText('S', supplyPt(15).x - 6, supplyPt(15).y)
    ctx.restore()
  }

  function drawLabel(ctx: CanvasRenderingContext2D, shift: number, label: string, alpha: number) {
    const pt = demandPt(85, shift)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = 'bold 13px Georgia, serif'
    ctx.fillStyle = DEMAND_COLOR
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, pt.x + 6, pt.y)
    ctx.restore()
  }

  function drawEq(ctx: CanvasRenderingContext2D, Q: number, P: number, ghost: boolean) {
    ctx.save()
    ctx.globalAlpha = ghost ? 0.25 : 1
    ctx.setLineDash(ghost ? [4, 3] : [4, 3])
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1
    ctx.globalAlpha = ghost ? 0.18 : 0.4
    ctx.beginPath()
    ctx.moveTo(px(Q), py(P))
    ctx.lineTo(px(Q), py(0))
    ctx.moveTo(px(Q), py(P))
    ctx.lineTo(px(0), py(P))
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = ghost ? 0.25 : 1
    ctx.beginPath()
    ctx.arc(px(Q), py(P), 6, 0, Math.PI * 2)
    if (ghost) {
      ctx.strokeStyle = '#1A1814'
      ctx.lineWidth = 2
      ctx.stroke()
    } else {
      ctx.fillStyle = '#1A1814'
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    const { GH } = dimRef.current
    ctx.globalAlpha = ghost ? 0.45 : 1
    ctx.font = '12px Georgia, serif'
    ctx.fillStyle = '#1A1814'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText(ghost ? 'Q₁' : (ghostShiftRef.current !== null ? 'Q₂' : 'Q*'), px(Q), PAD.top + GH + 8)
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(ghost ? 'P₁' : (ghostShiftRef.current !== null ? 'P₂' : 'P*'), PAD.left - 8, py(P))
    ctx.restore()
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { CW, CH } = dimRef.current
    ctx.clearRect(0, 0, CW, CH)

    drawAxes(ctx)
    drawSupply(ctx)

    if (ghostShiftRef.current !== null) {
      const gEq = equilibrium(ghostShiftRef.current)
      drawCurve(ctx, ghostShiftRef.current, 0.28, true)
      drawEq(ctx, gEq.Q, gEq.P, true)
      drawLabel(ctx, ghostShiftRef.current, 'D₁', 0.45)
    }

    drawCurve(ctx, shiftRef.current, 1, false)
    drawLabel(ctx, shiftRef.current, ghostShiftRef.current !== null ? 'D₂' : 'D', 1)
    const eq = equilibrium(shiftRef.current)
    drawEq(ctx, eq.Q, eq.P, false)
  }

  function animateTo(target: number, duration = 600) {
    const start = shiftRef.current
    const t0 = performance.now()
    if (animRef.current) cancelAnimationFrame(animRef.current)
    function tick(now: number) {
      const prog = Math.min((now - t0) / duration, 1)
      const e = ease(prog)
      shiftRef.current = start + (target - start) * e
      draw()
      if (prog < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }

  function applyScenario(idx: number) {
    ghostShiftRef.current = idx === 0 ? null : shiftRef.current
    setActiveIdx(idx)
    setDesc(SCENARIOS[idx].description)
    animateTo(SCENARIOS[idx].shift)
  }

  useLayoutEffect(() => { getDims(); draw() }, [])

  useEffect(() => {
    const onResize = () => { getDims(); draw() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <div
      style={{
        margin: '2.5rem 0',
        border: '1px solid var(--border)',
        borderRadius: 10,
        overflow: 'hidden',
        background: 'var(--surface)',
        borderTop: '3px solid',
        borderImage: 'linear-gradient(90deg, #C84B31, #2563A8) 1',
      }}
    >
      <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)' }}>
          Demand Shifts — click a scenario to animate
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        <div ref={containerRef} style={{ flex: '1 1 300px', padding: '1rem', minWidth: 0 }}>
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%' }} />
        </div>
        <div style={{ width: 260, flexShrink: 0, borderLeft: '1px solid var(--border)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)', margin: '0 0 0.25rem 0' }}>
            Conditions of Demand
          </p>
          {SCENARIOS.map((sc, i) => (
            <button
              key={i}
              onClick={() => applyScenario(i)}
              style={{
                padding: '0.45rem 0.75rem',
                border: '1px solid',
                borderColor: activeIdx === i ? 'var(--demand)' : 'var(--border)',
                borderRadius: 7,
                background: activeIdx === i ? '#fff5f4' : 'var(--bg)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                color: activeIdx === i ? 'var(--demand)' : 'var(--text)',
                fontWeight: activeIdx === i ? 600 : 400,
                textAlign: 'left',
              }}
            >
              {sc.label}
            </button>
          ))}
          {activeIdx >= 0 && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.6, padding: '0.625rem 0.75rem', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
              {desc}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
