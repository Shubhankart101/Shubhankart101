import { useEffect, useRef } from 'react'

export function SovietScreensaver({ fullScreen = false, onWake }) {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!fullScreen || typeof window === 'undefined') return undefined
    const wake = (event) => {
      event.preventDefault()
      event.stopPropagation()
      onWake?.()
    }
    window.addEventListener('keydown', wake, { capture: true })
    return () => window.removeEventListener('keydown', wake, { capture: true })
  }, [fullScreen, onWake])

  useEffect(() => {
    const canvas = canvasRef.current
    const host = hostRef.current
    if (!canvas || !host) return undefined
    let ctx = null
    try {
      ctx = canvas.getContext('2d')
    } catch {
      return undefined
    }
    if (!ctx) return undefined

    let rafId = 0
    const start = performance.now()
    let viewW = 640
    let viewH = 458

    const syncSize = () => {
      const rect = host.getBoundingClientRect()
      const rawW = fullScreen ? (rect.width || window.innerWidth || 640) : (rect.width || 640)
      const rawH = fullScreen ? (rect.height || window.innerHeight || 458) : (rect.height || 437)
      viewW = Math.max(260, Math.round(rawW))
      viewH = Math.max(200, Math.round(rawH))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.round(viewW * dpr)
      const targetH = Math.round(viewH * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    const resizeObs = typeof ResizeObserver === 'function' ? new ResizeObserver(syncSize) : null
    resizeObs?.observe(host)
    window.addEventListener('resize', syncSize)

    const draw = (now) => {
      const t = (now - start) / 1000
      const w = viewW
      const h = viewH
      const minDim = Math.min(w, h)
      const scale = Math.max(0.7, Math.min(minDim / 460, 1.85))
      const cx = w / 2
      const cy = h * 0.45

      ctx.fillStyle = '#070907'
      ctx.fillRect(0, 0, w, h)

      // Constructivist perspective grid
      ctx.strokeStyle = 'rgba(214, 58, 47, 0.22)'
      ctx.lineWidth = 1
      const step = Math.round(34 * scale)
      for (let x = (t * 14 * scale) % step; x < w; x += step) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = (t * 8 * scale) % step; y < h; y += step) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      // Orbit rings around stylized telemetry globe
      const globeR = 54 * scale
      const orbitRx = Math.min(126 * scale, w * 0.41)
      const orbitRy = 35 * scale
      ctx.save()
      ctx.translate(cx, cy)
      ctx.strokeStyle = '#d93829'
      ctx.lineWidth = Math.max(1.4, 1.6 * scale)
      ctx.beginPath()
      ctx.arc(0, 0, globeR, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255, 198, 72, 0.5)'
      ctx.beginPath()
      ctx.ellipse(0, 0, orbitRx, orbitRy, Math.sin(t * 0.25) * 0.25 - 0.35, 0, Math.PI * 2)
      ctx.stroke()

      // Five-point constructivist star emblem
      ctx.save()
      ctx.rotate(t * 0.3)
      ctx.strokeStyle = '#ffc648'
      ctx.fillStyle = 'rgba(217, 56, 41, 0.72)'
      ctx.beginPath()
      for (let i = 0; i < 10; i += 1) {
        const radius = (i % 2 === 0 ? 28 : 11) * scale
        const angle = (i * Math.PI) / 5 - Math.PI / 2
        const px = Math.cos(angle) * radius
        const py = Math.sin(angle) * radius
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      // Orbiting Sputnik telemetry beacon
      const tilt = Math.sin(t * 0.25) * 0.25 - 0.35
      const satAngle = t * 1.4
      const lx = Math.cos(satAngle) * orbitRx
      const ly = Math.sin(satAngle) * orbitRy
      const sx = lx * Math.cos(tilt) - ly * Math.sin(tilt)
      const sy = lx * Math.sin(tilt) + ly * Math.cos(tilt)
      ctx.fillStyle = '#6fe65f'
      ctx.beginPath()
      ctx.arc(sx, sy, Math.max(3.5, 4.2 * scale), 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#6fe65f'
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - 12 * scale, sy - 9 * scale)
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - 14 * scale, sy + 7 * scale)
      ctx.stroke()
      ctx.restore()

      // Retro Cyrillic/DevOps telemetry lines (bounded cleanly to viewport width)
      const headlineSize = Math.max(12, Math.min(Math.round(15 * scale), Math.floor(w / 26)))
      const subSize = Math.max(10, Math.min(Math.round(11 * scale), Math.floor(w / 36)))
      const bottomPad = Math.max(22, Math.round(24 * scale))

      ctx.fillStyle = '#ffc648'
      ctx.font = `700 ${headlineSize}px monospace`
      ctx.textAlign = 'center'
      ctx.fillText('ЭВМ «СОЮЗ-1989» · ОЖИДАНИЕ ОПЕРАТОРА', cx, h - bottomPad - subSize * 3.8)

      ctx.fillStyle = '#6fe65f'
      ctx.font = `600 ${subSize}px monospace`
      const pulseHex = Math.floor(t * 16).toString(16).toUpperCase().padStart(4, '0')
      ctx.fillText(`СПУТНИК В СЕТИ · ЦОД-89 · ПОТОК 0x${pulseHex}`, cx, h - bottomPad - subSize * 1.9)

      ctx.fillStyle = '#efeae0'
      ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 2))
      ctx.fillText('CLICK OR PRESS ANY KEY TO WAKE CONSOLE', cx, h - bottomPad)
      ctx.globalAlpha = 1

      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
      for (let row = 0; row < h; row += 3) {
        ctx.fillRect(0, row, w, 1)
      }

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObs?.disconnect()
      window.removeEventListener('resize', syncSize)
    }
  }, [fullScreen])

  return (
    <button
      ref={hostRef}
      type="button"
      className={fullScreen ? 'soviet-saver is-global' : 's7-screensaver soviet-saver'}
      aria-label="Soviet CRT starfield screensaver, click to wake"
      onClick={() => onWake?.()}
    >
      <canvas ref={canvasRef} className="soviet-saver-canvas" />
      <span className="sr-only">ЭВМ СОЮЗ-1989 · Click or move pointer to resume session</span>
    </button>
  )
}
