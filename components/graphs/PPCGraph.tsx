'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PAD = { top: 28, right: 44, bottom: 52, left: 68 }

type Mode = 'tradeoff' | 'shift'

interface Scenario {
  label: string
  description: string
  scale: number
}

const SHIFT_SCENARIOS: Scenario[] = [
  { label: 'Baseline', description: 'The economy operates on its production possibility curve, using all resources efficiently.', scale: 1 },
  { label: 'Economic growth', description: 'Improved technology or more resources shifts the PPC outward — more of both goods can now be produced.', scale: 1.28 },
  { label: 'War / disaster', description: 'Destruction of capital or loss of labour shifts the PPC inward — the economy can now produce less of both goods.', scale: 0.75 },
]

function ease(p: number) {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
}

export function PPCGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const dimRef = useRef({ CW: 0, CH: 0, GW: 0, GH: 0 })
  const animRef = useRef<number | null>(null)

  const [mode, setMode] = useState<Mode>('tradeoff')
  const [scenarioIdx, setScenarioIdx] = useState(0)

  // tradeoff mode: t is position along curve 0..1
  const tRef = useRef(0.5)
  const scaleRef = useRef(1)
  const ghostScaleRef = useRef<number | null>(null)
  const draggingRef = useRef(false)

  function getDims() {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const rect = container.getBoundingClientRect()
    const CW = rect.width
    const CH = Math.max(280, Math.min(CW * 0.75, 400))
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

  // PPC: quarter ellipse.  Consumer goods on X axis, Capital goods on Y axis
  // Point at param t (0..1): x = scale * cos(t * pi/2), y = scale * sin(t * pi/2) in [0,1] space
  function ppcPoint(t: number, scale: number) {
    const { GW, GH } = dimRef.current
    const rawX = scale * Math.cos(t * Math.PI / 2)
    const rawY = scale * Math.sin(t * Math.PI / 2)
    return {
      x: PAD.left + rawX * GW,
      y: PAD.top + (1 - rawY) * GH,
    }
  }

  function drawAxes(ctx: CanvasRenderingContext2D) {
    const { GW, GH } = dimRef.current
    ctx.save()
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1.5
    ctx.setLineDash([])
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.moveTo(PAD.left, PAD.top)
    ctx.lineTo(PAD.left, PAD.top + GH + 10)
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

    // Labels
    ctx.font = '11px Georgia, serif'
    ctx.fillStyle = '#8C8680'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.fillText('0', PAD.left - 6, PAD.top + GH + 4)

    ctx.font = '12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText('Consumer Goods', PAD.left + GW / 2, PAD.top + GH + 44)
    ctx.save()
    ctx.translate(14, PAD.top + GH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText('Capital Goods', 0, 0)
    ctx.restore()
    ctx.restore()
  }

  function drawPPC(ctx: CanvasRenderingContext2D, scale: number, alpha: number, dashed: boolean) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = '#2563A8'
    ctx.lineWidth = 2.5
    if (dashed) ctx.setLineDash([6, 4])
    else ctx.setLineDash([])
    ctx.beginPath()
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      const pt = ppcPoint(t, scale)
      if (i === 0) ctx.moveTo(pt.x, pt.y)
      else ctx.lineTo(pt.x, pt.y)
    }
    ctx.stroke()
    ctx.restore()
  }

  function drawPoint(ctx: CanvasRenderingContext2D, t: number, scale: number, inside = false) {
    const pt = ppcPoint(t, scale)
    ctx.save()
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2)
    ctx.fillStyle = inside ? '#C84B31' : '#1A1814'
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
  }

  function drawTradeoffLabels(ctx: CanvasRenderingContext2D, t: number, scale: number) {
    const { GH } = dimRef.current
    const pt = ppcPoint(t, scale)
    const rawX = scale * Math.cos(t * Math.PI / 2)
    const rawY = scale * Math.sin(t * Math.PI / 2)

    ctx.save()
    ctx.font = '12px Georgia, serif'
    ctx.fillStyle = '#1A1814'

    // Dashed reference lines
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = '#1A1814'
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.4
    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
    ctx.lineTo(pt.x, PAD.top + GH)
    ctx.moveTo(pt.x, pt.y)
    ctx.lineTo(PAD.left, pt.y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 1

    // Q labels
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText('C*', pt.x, PAD.top + GH + 8)
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.fillText('K*', PAD.left - 8, pt.y)

    // Opportunity cost callout
    const consumerPct = Math.round(rawX * 100)
    const capitalPct = Math.round(rawY * 100)
    ctx.font = '11px system-ui, sans-serif'
    ctx.fillStyle = '#8C8680'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(
      `Consumer: ${consumerPct}%  |  Capital: ${capitalPct}%`,
      PAD.left + 4,
      PAD.top + 6
    )
    ctx.restore()
  }

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { CW, CH } = dimRef.current
    ctx.clearRect(0, 0, CW, CH)

    drawAxes(ctx)

    if (mode === 'tradeoff') {
      drawPPC(ctx, scaleRef.current, 1, false)
      drawPoint(ctx, tRef.current, scaleRef.current)
      drawTradeoffLabels(ctx, tRef.current, scaleRef.current)
    } else {
      // shift mode: draw ghost if exists
      if (ghostScaleRef.current !== null) {
        drawPPC(ctx, ghostScaleRef.current, 0.28, true)
      }
      drawPPC(ctx, scaleRef.current, 1, false)
    }
  }

  function animateTo(targetScale: number, duration = 600) {
    const startScale = scaleRef.current
    const t0 = performance.now()
    if (animRef.current) cancelAnimationFrame(animRef.current)

    function tick(now: number) {
      const prog = Math.min((now - t0) / duration, 1)
      const e = ease(prog)
      scaleRef.current = startScale + (targetScale - startScale) * e
      draw()
      if (prog < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }

  function applyScenario(idx: number) {
    ghostScaleRef.current = scaleRef.current
    setScenarioIdx(idx)
    animateTo(SHIFT_SCENARIOS[idx].scale)
    if (idx === 0) ghostScaleRef.current = null
  }

  // Drag along PPC for tradeoff mode
  function getCanvasX(e: MouseEvent | TouchEvent) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    return clientX - rect.left
  }

  function onPointerDown(_e: MouseEvent | TouchEvent) {
    if (mode !== 'tradeoff') return
    draggingRef.current = true
  }
  function onPointerMove(e: MouseEvent | TouchEvent) {
    if (!draggingRef.current || mode !== 'tradeoff') return
    const x = getCanvasX(e)
    const { GW } = dimRef.current
    const rawX = Math.max(0.05, Math.min(0.95, (x - PAD.left) / GW))
    // t = arccos(rawX / scale) / (pi/2)
    const t = Math.acos(Math.min(rawX / scaleRef.current, 1)) / (Math.PI / 2)
    tRef.current = Math.max(0.05, Math.min(0.95, t))
    draw()
  }
  function onPointerUp() {
    draggingRef.current = false
  }

  useLayoutEffect(() => {
    getDims()
    draw()
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current!
    const onResize = () => { getDims(); draw() }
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
  }, [mode])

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
          justifyContent: 'space-between',
          flexWrap: 'wrap',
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
          Production Possibility Curve
        </span>
        <div style={{ display: 'flex', gap: '0.375rem' }}>
          {(['tradeoff', 'shift'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); ghostScaleRef.current = null; setScenarioIdx(0); scaleRef.current = 1 }}
              style={{
                padding: '0.3rem 0.7rem',
                border: '1px solid',
                borderColor: mode === m ? 'var(--supply)' : 'var(--border)',
                borderRadius: 6,
                background: mode === m ? '#eef4ff' : 'var(--bg)',
                cursor: 'pointer',
                fontSize: '0.75rem',
                color: mode === m ? 'var(--supply)' : 'var(--muted)',
                fontWeight: mode === m ? 600 : 400,
              }}
            >
              {m === 'tradeoff' ? 'Move along curve' : 'Shift curve'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        <div ref={containerRef} style={{ flex: '1 1 300px', padding: '1rem', minWidth: 0 }}>
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%', cursor: mode === 'tradeoff' ? 'ew-resize' : 'default' }} />
        </div>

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
          {mode === 'tradeoff' ? (
            <>
              <p style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)', margin: '0 0 0.25rem 0' }}>
                Opportunity Cost
              </p>
              <p style={{ fontSize: '0.83rem', color: 'var(--text)', lineHeight: 1.6, margin: 0 }}>
                Drag the point along the curve. Each move toward more consumer goods requires giving up capital goods — that is the opportunity cost.
              </p>
              <p style={{ fontSize: '0.83rem', color: 'var(--text)', lineHeight: 1.6, margin: 0, marginTop: '0.5rem' }}>
                Points <strong>on</strong> the curve are productively efficient. Points <strong>inside</strong> are inefficient. Points <strong>outside</strong> are currently unattainable.
              </p>
            </>
          ) : (
            <>
              <p style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)', margin: '0 0 0.25rem 0' }}>
                Scenarios
              </p>
              {SHIFT_SCENARIOS.map((sc, i) => (
                <button
                  key={i}
                  onClick={() => applyScenario(i)}
                  style={{
                    padding: '0.45rem 0.75rem',
                    border: '1px solid',
                    borderColor: scenarioIdx === i ? 'var(--supply)' : 'var(--border)',
                    borderRadius: 7,
                    background: scenarioIdx === i ? '#eef4ff' : 'var(--bg)',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    color: scenarioIdx === i ? 'var(--supply)' : 'var(--text)',
                    fontWeight: scenarioIdx === i ? 600 : 400,
                    textAlign: 'left',
                  }}
                >
                  {sc.label}
                </button>
              ))}
              <p style={{ fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.6, marginTop: '0.5rem', padding: '0.625rem 0.75rem', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
                {SHIFT_SCENARIOS[scenarioIdx].description}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
