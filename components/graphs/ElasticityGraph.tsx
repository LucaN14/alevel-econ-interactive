'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PAD = { top: 28, right: 44, bottom: 52, left: 68 }
const DEMAND_COLOR = '#C84B31'

// Demand: linear P = intercept - slope * Q
// slope controlled by slider: higher slope = steeper = less elastic

function ease(p: number) {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
}

type Preset = 'elastic' | 'unitary' | 'inelastic'

export function ElasticityGraph() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const dimRef = useRef({ CW: 0, CH: 0, GW: 0, GH: 0 })
  const slopeRef = useRef(1.0)  // 0.3 = flat/elastic, 3.0 = steep/inelastic
  const priceRef = useRef(60)   // current price point
  const animRef = useRef<number | null>(null)

  const [slope, setSlope] = useState(1.0)
  const [price, setPrice] = useState(60)

  // Derived: intercept fixed at 100. P = 100 - slope * Q → Q = (100-P)/slope
  // PED at point = (dQ/dP) * (P/Q) = (-1/slope) * (P/Q)
  function computePED(sl: number, pr: number) {
    const intercept = 100
    const Q = (intercept - pr) / sl
    if (Q <= 0) return -Infinity
    return (-1 / sl) * (pr / Q)
  }

  function computeTR(sl: number, pr: number) {
    const intercept = 100
    const Q = Math.max(0, (intercept - pr) / sl)
    return pr * Q
  }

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

  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const { CW, CH, GW, GH } = dimRef.current
    ctx.clearRect(0, 0, CW, CH)

    const sl = slopeRef.current
    const pr = priceRef.current
    const intercept = 100
    const Q_at_price = Math.max(0, (intercept - pr) / sl)

    // Axes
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
    ctx.moveTo(PAD.left - 4, PAD.top + 4); ctx.lineTo(PAD.left, PAD.top); ctx.lineTo(PAD.left + 4, PAD.top + 4)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(PAD.left + GW - 4, PAD.top + GH - 4); ctx.lineTo(PAD.left + GW, PAD.top + GH); ctx.lineTo(PAD.left + GW - 4, PAD.top + GH + 4)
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

    // TR rectangle (shaded)
    if (Q_at_price > 0 && pr > 0) {
      ctx.save()
      ctx.fillStyle = DEMAND_COLOR
      ctx.globalAlpha = 0.1
      ctx.fillRect(px(0), py(pr), px(Q_at_price) - px(0), py(0) - py(pr))
      ctx.globalAlpha = 0.3
      ctx.strokeStyle = DEMAND_COLOR
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.strokeRect(px(0), py(pr), px(Q_at_price) - px(0), py(0) - py(pr))
      ctx.restore()
    }

    // Demand curve: P = 100 - slope * Q mapped to 0-100 space
    // At Q=0: P=100 (top of y-axis area), at P=0: Q=100/slope
    ctx.save()
    ctx.strokeStyle = DEMAND_COLOR
    ctx.lineWidth = 2.5
    ctx.setLineDash([])
    ctx.beginPath()
    const qMax = intercept / sl  // Q where P=0
    const steps = 80
    for (let i = 0; i <= steps; i++) {
      const q = (i / steps) * Math.min(qMax, 100)
      const p = intercept - sl * q
      if (i === 0) ctx.moveTo(px(q), py(p))
      else ctx.lineTo(px(q), py(p))
    }
    ctx.stroke()
    // D label
    const labelQ = Math.min(qMax * 0.85, 80)
    const labelP = intercept - sl * labelQ
    ctx.font = 'bold 13px Georgia, serif'
    ctx.fillStyle = DEMAND_COLOR
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('D', px(labelQ) + 6, py(Math.max(labelP, 2)))
    ctx.restore()

    // Reference lines from price point
    if (Q_at_price > 0) {
      ctx.save()
      ctx.strokeStyle = '#1A1814'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 3])
      ctx.globalAlpha = 0.4
      ctx.beginPath()
      ctx.moveTo(px(Q_at_price), py(pr))
      ctx.lineTo(px(Q_at_price), py(0))
      ctx.moveTo(px(Q_at_price), py(pr))
      ctx.lineTo(px(0), py(pr))
      ctx.stroke()
      ctx.restore()

      // Equilibrium dot
      ctx.save()
      ctx.beginPath()
      ctx.arc(px(Q_at_price), py(pr), 6, 0, Math.PI * 2)
      ctx.fillStyle = '#1A1814'
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()

      // Labels
      ctx.save()
      ctx.font = '12px Georgia, serif'
      ctx.fillStyle = '#1A1814'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText('Q*', px(Q_at_price), PAD.top + GH + 8)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText('P*', PAD.left - 8, py(pr))
      ctx.restore()
    }
  }

  function animateSlope(targetSlope: number) {
    const startSlope = slopeRef.current
    const t0 = performance.now()
    if (animRef.current) cancelAnimationFrame(animRef.current)
    function tick(now: number) {
      const prog = Math.min((now - t0) / 600, 1)
      const e = ease(prog)
      slopeRef.current = startSlope + (targetSlope - startSlope) * e
      draw()
      if (prog < 1) animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }

  function applyPreset(preset: Preset) {
    const targets: Record<Preset, number> = { elastic: 0.35, unitary: 1.0, inelastic: 2.8 }
    const target = targets[preset]
    setSlope(target)
    animateSlope(target)
  }

  function onSlopeChange(val: number) {
    setSlope(val)
    slopeRef.current = val
    draw()
  }

  function onPriceChange(val: number) {
    setPrice(val)
    priceRef.current = val
    draw()
  }

  useLayoutEffect(() => { getDims(); draw() }, [])

  useEffect(() => {
    const onResize = () => { getDims(); draw() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const ped = computePED(slope, price)
  const tr = computeTR(slope, price)
  const pedAbs = Math.abs(ped)
  const pedLabel = !isFinite(pedAbs) ? '∞' : pedAbs.toFixed(2)
  const elasticityDesc =
    !isFinite(pedAbs) ? 'Perfectly elastic' :
    pedAbs > 1.001 ? 'Elastic (|PED| > 1)' :
    pedAbs < 0.999 ? 'Inelastic (|PED| < 1)' :
    'Unitary elastic (|PED| = 1)'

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
          Price Elasticity of Demand
        </span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        <div ref={containerRef} style={{ flex: '1 1 300px', padding: '1rem', minWidth: 0 }}>
          <canvas ref={canvasRef} style={{ display: 'block', width: '100%' }} />
        </div>
        <div style={{ width: 260, flexShrink: 0, borderLeft: '1px solid var(--border)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

          {/* PED readout */}
          <div style={{ padding: '0.75rem', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)', margin: '0 0 0.375rem 0' }}>PED Value</p>
            <p style={{ fontFamily: 'Georgia, serif', fontSize: '1.5rem', fontWeight: 600, color: DEMAND_COLOR, margin: 0, letterSpacing: '-0.02em' }}>
              {pedLabel}
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: '0.25rem 0 0 0' }}>{elasticityDesc}</p>
          </div>

          {/* TR readout */}
          <div style={{ padding: '0.75rem', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--border)' }}>
            <p style={{ fontSize: '0.68rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--muted)', margin: '0 0 0.375rem 0' }}>Total Revenue (P × Q)</p>
            <p style={{ fontFamily: 'Georgia, serif', fontSize: '1.3rem', fontWeight: 600, color: '#1A1814', margin: 0 }}>
              {tr.toFixed(0)} units²
            </p>
            <p style={{ fontSize: '0.72rem', color: 'var(--muted)', margin: '0.2rem 0 0 0' }}>Shaded rectangle on graph</p>
          </div>

          {/* Curve steepness */}
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 6 }}>
              Curve steepness
            </label>
            <input
              type="range"
              min={0.25}
              max={3.5}
              step={0.05}
              value={slope}
              onChange={(e) => onSlopeChange(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: DEMAND_COLOR }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--muted)', marginTop: 2 }}>
              <span>Flat (elastic)</span>
              <span>Steep (inelastic)</span>
            </div>
          </div>

          {/* Price slider */}
          <div>
            <label style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 6 }}>
              Price point (P*)
            </label>
            <input
              type="range"
              min={10}
              max={90}
              step={1}
              value={price}
              onChange={(e) => onPriceChange(parseInt(e.target.value))}
              style={{ width: '100%', accentColor: '#1A1814' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--muted)', marginTop: 2 }}>
              <span>Low price</span>
              <span>High price</span>
            </div>
          </div>

          {/* Presets */}
          <div>
            <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 0.375rem 0' }}>Presets</p>
            <div style={{ display: 'flex', gap: '0.375rem' }}>
              {(['elastic', 'unitary', 'inelastic'] as Preset[]).map((p) => (
                <button
                  key={p}
                  onClick={() => applyPreset(p)}
                  style={{
                    flex: 1,
                    padding: '0.35rem 0',
                    border: '1px solid var(--border)',
                    borderRadius: 6,
                    background: 'var(--bg)',
                    cursor: 'pointer',
                    fontSize: '0.72rem',
                    color: 'var(--text)',
                  }}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
