'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PAD = { top: 28, right: 44, bottom: 52, left: 68 }
const DEMAND_COLOR = '#C84B31'
const SUPPLY_COLOR = '#2563A8'

interface CurveState {
  demandShift: number  // 0 = baseline, positive = right shift
  supplyShift: number
}

interface Ghost {
  demandShift: number
  supplyShift: number
}

interface ScenarioButton {
  label: string
  description: string
  demand?: number
  supply?: number
}

const SCENARIOS: ScenarioButton[] = [
  { label: 'Reset', description: 'Return to initial equilibrium.', demand: 0, supply: 0 },
  { label: 'Income rises', description: 'Consumer income increases — demand shifts right for normal goods.', demand: 18, supply: 0 },
  { label: 'Income falls', description: 'Consumer income falls — demand shifts left for normal goods.', demand: -18, supply: 0 },
  { label: 'Substitute price rises', description: 'The price of a substitute good rises, making this good relatively cheaper — demand shifts right.', demand: 14, supply: 0 },
  { label: 'Tastes shift in', description: 'A trend or fashion increases consumer preference for this good — demand shifts right.', demand: 16, supply: 0 },
  { label: 'Input costs fall', description: 'Production costs fall (e.g. cheaper raw materials) — supply shifts right.', demand: 0, supply: 18 },
  { label: 'Technology improves', description: 'New technology raises productivity — supply shifts right.', demand: 0, supply: 16 },
  { label: 'Subsidy granted', description: 'Government subsidises production — supply shifts right.', demand: 0, supply: 20 },
  { label: 'Tax imposed', description: 'A per-unit tax raises production costs — supply shifts left.', demand: 0, supply: -18 },
]

function ease(p: number) {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
}

export function SupplyDemandGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef<CurveState>({ demandShift: 0, supplyShift: 0 })
  const ghostRef = useRef<Ghost | null>(null)
  const animRef = useRef<number | null>(null)
  const dimRef = useRef({ CW: 0, CH: 0, GW: 0, GH: 0 })
  const draggingRef = useRef<null | 'demand' | 'supply'>(null)

  const [activeScenario, setActiveScenario] = useState(0)
  const [scenarioDesc, setScenarioDesc] = useState(SCENARIOS[0].description)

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
    dimRef.current = {
      CW,
      CH,
      GW: CW - PAD.left - PAD.right,
      GH: CH - PAD.top - PAD.bottom,
    }
  }

  function px(v: number) {
    return PAD.left + (v / 100) * dimRef.current.GW
  }
  function py(v: number) {
    return PAD.top + (1 - v / 100) * dimRef.current.GH
  }

  // Demand: P = 90 - Q + shift  →  passes from high-P/low-Q to low-P/high-Q
  // Supply: P = 10 + Q - shift
  function demandPt(q: number, shift: number) {
    return { x: px(q), y: py(90 - q + shift) }
  }
  function supplyPt(q: number, shift: number) {
    return { x: px(q), y: py(10 + q - shift) }
  }

  function equilibrium(dShift: number, sShift: number) {
    // 90 - Q + dShift = 10 + Q - sShift  →  2Q = 80 + dShift + sShift
    const Q = (80 + dShift + sShift) / 2
    const P = 90 - Q + dShift
    return { Q, P }
  }

  function drawCurve(
    ctx: CanvasRenderingContext2D,
    shift: number,
    type: 'demand' | 'supply',
    alpha = 1,
    dashed = false
  ) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = type === 'demand' ? DEMAND_COLOR : SUPPLY_COLOR
    ctx.lineWidth = 2.5
    if (dashed) ctx.setLineDash([6, 4])
    else ctx.setLineDash([])
    ctx.beginPath()
    for (let q = 0; q <= 100; q += 2) {
      const pt = type === 'demand' ? demandPt(q, shift) : supplyPt(q, shift)
      if (q === 0) ctx.moveTo(pt.x, pt.y)
      else ctx.lineTo(pt.x, pt.y)
    }
    ctx.stroke()
    ctx.restore()
  }

  function drawDragHandle(
    ctx: CanvasRenderingContext2D,
    shift: number,
    type: 'demand' | 'supply'
  ) {
    const q = type === 'demand' ? 30 : 70
    const pt = type === 'demand' ? demandPt(q, shift) : supplyPt(q, shift)
    ctx.save()
    ctx.globalAlpha = 0.6
    ctx.strokeStyle = type === 'demand' ? DEMAND_COLOR : SUPPLY_COLOR
    ctx.lineWidth = 1.5
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, 14, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  function drawRefLines(ctx: CanvasRenderingContext2D, Q: number, P: number) {
    ctx.save()
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 3])
    ctx.globalAlpha = 0.4
    ctx.beginPath()
    ctx.moveTo(px(Q), py(P))
    ctx.lineTo(px(Q), py(0))
    ctx.moveTo(px(Q), py(P))
    ctx.lineTo(px(0), py(P))
    ctx.stroke()
    ctx.restore()
  }

  function drawEquilibriumDot(ctx: CanvasRenderingContext2D, Q: number, P: number, ghost = false) {
    ctx.save()
    ctx.globalAlpha = ghost ? 0.25 : 1
    const x = px(Q), y = py(P)
    ctx.beginPath()
    ctx.arc(x, y, 6, 0, Math.PI * 2)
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
    ctx.restore()
  }

  function drawAxisLabels(
    ctx: CanvasRenderingContext2D,
    Q: number,
    P: number,
    label: string,
    alpha = 1
  ) {
    const { GH } = dimRef.current
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = '12px Georgia, serif'
    ctx.fillStyle = '#1A1814'

    // Q* below x-axis
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText(label.replace('P', 'Q'), px(Q), PAD.top + GH + 8)

    // P* left of y-axis
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, PAD.left - 8, py(P))

    ctx.restore()
  }

  function drawAxes(ctx: CanvasRenderingContext2D) {
    const { GW, GH } = dimRef.current
    ctx.save()
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1.5
    ctx.setLineDash([])
    ctx.globalAlpha = 1
    ctx.beginPath()
    // y-axis
    ctx.moveTo(PAD.left, PAD.top)
    ctx.lineTo(PAD.left, PAD.top + GH + 10)
    // x-axis
    ctx.moveTo(PAD.left - 10, PAD.top + GH)
    ctx.lineTo(PAD.left + GW, PAD.top + GH)
    ctx.stroke()

    // Arrowheads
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

    // Origin 0
    ctx.font = '11px Georgia, serif'
    ctx.fillStyle = '#8C8680'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.fillText('0', PAD.left - 6, PAD.top + GH + 4)

    // Axis name labels
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = '#8C8680'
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

  function drawCurveLabel(
    ctx: CanvasRenderingContext2D,
    shift: number,
    type: 'demand' | 'supply',
    label: string,
    alpha = 1
  ) {
    const q = type === 'demand' ? 85 : 15
    const pt = type === 'demand' ? demandPt(q, shift) : supplyPt(q, shift)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = 'bold 13px Georgia, serif'
    ctx.fillStyle = type === 'demand' ? DEMAND_COLOR : SUPPLY_COLOR
    ctx.textAlign = type === 'demand' ? 'left' : 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, pt.x + (type === 'demand' ? 6 : -6), pt.y)
    ctx.restore()
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { CW, CH } = dimRef.current
    ctx.clearRect(0, 0, CW, CH)

    const state = stateRef.current
    const ghost = ghostRef.current

    drawAxes(ctx)

    // Draw ghost curves + ghost eq if scenario active
    if (ghost) {
      drawCurve(ctx, ghost.demandShift, 'demand', 0.28, true)
      drawCurve(ctx, ghost.supplyShift, 'supply', 0.28, true)
      const gEq = equilibrium(ghost.demandShift, ghost.supplyShift)
      drawEquilibriumDot(ctx, gEq.Q, gEq.P, true)
      drawAxisLabels(ctx, gEq.Q, gEq.P, 'P₁', 0.45)
    }

    // Live curves
    drawCurve(ctx, state.demandShift, 'demand')
    drawCurve(ctx, state.supplyShift, 'supply')
    drawCurveLabel(ctx, state.demandShift, 'demand', 'D')
    drawCurveLabel(ctx, state.supplyShift, 'supply', 'S')
    drawDragHandle(ctx, state.demandShift, 'demand')
    drawDragHandle(ctx, state.supplyShift, 'supply')

    // Live equilibrium
    const eq = equilibrium(state.demandShift, state.supplyShift)
    drawRefLines(ctx, eq.Q, eq.P)
    drawEquilibriumDot(ctx, eq.Q, eq.P)
    drawAxisLabels(ctx, eq.Q, eq.P, ghost ? 'P₂' : 'P*')
  }

  function animateTo(target: CurveState, duration = 600) {
    const start = { ...stateRef.current }
    const t0 = performance.now()
    if (animRef.current) cancelAnimationFrame(animRef.current)

    function tick(now: number) {
      const prog = Math.min((now - t0) / duration, 1)
      const e = ease(prog)
      stateRef.current = {
        demandShift: start.demandShift + (target.demandShift - start.demandShift) * e,
        supplyShift: start.supplyShift + (target.supplyShift - start.supplyShift) * e,
      }
      draw()
      if (prog < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }

  function applyScenario(idx: number) {
    const sc = SCENARIOS[idx]
    // freeze ghost at current position before animation
    ghostRef.current = idx === 0 ? null : { ...stateRef.current }
    setActiveScenario(idx)
    setScenarioDesc(sc.description)
    animateTo({ demandShift: sc.demand ?? 0, supplyShift: sc.supply ?? 0 })
    if (idx === 0) ghostRef.current = null
  }

  // Drag handling
  function getCanvasPos(e: MouseEvent | TouchEvent) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    return { x: clientX - rect.left, y: clientY - rect.top }
  }

  function hitTest(x: number, y: number): 'demand' | 'supply' | null {
    const state = stateRef.current
    for (const type of ['demand', 'supply'] as const) {
      const q = type === 'demand' ? 30 : 70
      const pt = type === 'demand' ? demandPt(q, state.demandShift) : supplyPt(q, state.supplyShift)
      if (Math.hypot(x - pt.x, y - pt.y) < 20) return type
    }
    return null
  }

  function onPointerDown(e: MouseEvent | TouchEvent) {
    const { x, y } = getCanvasPos(e)
    const hit = hitTest(x, y)
    if (!hit) return
    draggingRef.current = hit
    ghostRef.current = null
    setActiveScenario(-1)
  }

  function onPointerMove(e: MouseEvent | TouchEvent) {
    if (!draggingRef.current) return
    const { x } = getCanvasPos(e)
    const { GW } = dimRef.current
    const q = Math.max(5, Math.min(95, ((x - PAD.left) / GW) * 100))
    const type = draggingRef.current

    if (type === 'demand') {
      // drag handle is at q=30, shift derived from x position
      const shift = (q - 30) * 0.8
      stateRef.current = { ...stateRef.current, demandShift: Math.max(-25, Math.min(30, shift)) }
    } else {
      // supply drag handle at q=70
      const shift = (70 - q) * 0.8
      stateRef.current = { ...stateRef.current, supplyShift: Math.max(-25, Math.min(30, shift)) }
    }
    draw()
  }

  function onPointerUp() {
    draggingRef.current = null
  }

  useLayoutEffect(() => {
    getDims()
    draw()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current!
    const onResize = () => {
      getDims()
      draw()
    }
    window.addEventListener('resize', onResize)
    canvas.addEventListener('mousedown', onPointerDown)
    window.addEventListener('mousemove', onPointerMove)
    window.addEventListener('mouseup', onPointerUp)
    canvas.addEventListener('touchstart', onPointerDown, { passive: true })
    window.addEventListener('touchmove', onPointerMove, { passive: true })
    window.addEventListener('touchend', onPointerUp)

    return () => {
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('mousemove', onPointerMove)
      window.removeEventListener('mouseup', onPointerUp)
      canvas.removeEventListener('touchstart', onPointerDown)
      window.removeEventListener('touchmove', onPointerMove)
      window.removeEventListener('touchend', onPointerUp)
    }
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
          Supply &amp; Demand
        </span>
        <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>— drag curves or click a scenario</span>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 0,
        }}
      >
        {/* Canvas */}
        <div
          ref={containerRef}
          style={{ flex: '1 1 300px', padding: '1rem', minWidth: 0 }}
        >
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%', cursor: 'crosshair' }} />
        </div>

        {/* Controls */}
        <div
          style={{
            width: 260,
            flexShrink: 0,
            borderLeft: '1px solid var(--border)',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <p
            style={{
              fontSize: '0.7rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: 'var(--muted)',
              margin: '0 0 0.25rem 0',
            }}
          >
            Scenarios
          </p>
          {SCENARIOS.map((sc, i) => (
            <button
              key={i}
              onClick={() => applyScenario(i)}
              style={{
                padding: '0.45rem 0.75rem',
                border: '1px solid',
                borderColor: activeScenario === i ? 'var(--accent)' : 'var(--border)',
                borderRadius: 7,
                background: activeScenario === i ? '#fff5f4' : 'var(--bg)',
                cursor: 'pointer',
                fontSize: '0.8rem',
                color: activeScenario === i ? 'var(--accent)' : 'var(--text)',
                fontWeight: activeScenario === i ? 600 : 400,
                textAlign: 'left',
                transition: 'all 0.1s',
              }}
            >
              {sc.label}
            </button>
          ))}

          {activeScenario >= 0 && (
            <p
              style={{
                marginTop: '0.75rem',
                fontSize: '0.8rem',
                color: 'var(--muted)',
                lineHeight: 1.6,
                padding: '0.625rem 0.75rem',
                background: 'var(--bg)',
                borderRadius: 8,
                border: '1px solid var(--border)',
              }}
            >
              {scenarioDesc}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
