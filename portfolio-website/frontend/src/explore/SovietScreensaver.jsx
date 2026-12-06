import { useEffect, useRef } from 'react'

export function SovietScreensaver({ fullScreen = false, onWake }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    let ctx = null
    try {
      ctx = canvas.getContext('2d')
    } catch {
      return undefined
    }
    if (!ctx) return undefined

    let rafId = 0
    let start = performance.now()

    const draw = (now) => {
      const t = (now - start) / 1000
      const w = canvas.width
      const h = canvas.height
      const cx = w / 2
      const cy = h / 2 - 12

      ctx.fillStyle = '#070907'
      ctx.fillRect(0, 0, w, h)

      // Constructivist perspective grid
      ctx.strokeStyle = 'rgba(214, 58, 47, 0.22)'
      ctx.lineWidth = 1
      const step = 32
      for (let x = (t * 14) % step; x < w; x += step) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = (t * 8) % step; y < h; y += step) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      // Orbit rings around stylized telemetry globe
      ctx.save()
      ctx.translate(cx, cy)
      ctx.strokeStyle = '#d93829'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(0, 0, 56, 0, Math.PI * 2)
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255, 198, 72, 0.5)'
      ctx.beginPath()
      ctx.ellipse(0, 0, 128, 36, Math.sin(t * 0.25) * 0.25 - 0.35, 0, Math.PI * 2)
      ctx.stroke()

      // Five-point constructivist star emblem
      ctx.save()
      ctx.rotate(t * 0.3)
      ctx.strokeStyle = '#ffc648'
      ctx.fillStyle = 'rgba(217, 56, 41, 0.72)'
      ctx.beginPath()
      for (let i = 0; i < 10; i += 1) {
        const radius = i % 2 === 0 ? 28 : 11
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
      const lx = Math.cos(satAngle) * 128
      const ly = Math.sin(satAngle) * 36
      const sx = lx * Math.cos(tilt) - ly * Math.sin(tilt)
      const sy = lx * Math.sin(tilt) + ly * Math.cos(tilt)
      ctx.fillStyle = '#6fe65f'
      ctx.beginPath()
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#6fe65f'
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - 12, sy - 9)
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - 14, sy + 7)
      ctx.stroke()
      ctx.restore()

      // Retro Cyrillic/DevOps telemetry lines & CRT scanlines
      ctx.fillStyle = '#ffc648'
      ctx.font = '700 15px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('ЭВМ «СОЮЗ-1989» · ОЖИДАНИЕ ОПЕРАТОРА', cx, h - 68)
      ctx.fillStyle = '#6fe65f'
      ctx.font = '600 11px monospace'
      const pulseHex = Math.floor(t * 16).toString(16).toUpperCase().padStart(4, '0')
      ctx.fillText(`СПУТНИК В СЕТИ · СЕКТОР ЦОД-89 · ПОТОК 0x${pulseHex}`, cx, h - 46)
      ctx.fillStyle = '#efeae0'
      ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 2))
      ctx.fillText('CLICK OR PRESS ANY KEY TO WAKE CONSOLE', cx, h - 22)
      ctx.globalAlpha = 1

      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
      for (let row = 0; row < h; row += 3) {
        ctx.fillRect(0, row, w, 1)
      }

      rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  return (
    <button
      type="button"
      className={fullScreen ? 'soviet-saver is-global' : 's7-screensaver soviet-saver'}
      aria-label="Soviet CRT starfield screensaver, click to wake"
      onClick={() => onWake?.()}
    >
      <canvas ref={canvasRef} width={640} height={458} className="soviet-saver-canvas" />
      <span className="sr-only">ЭВМ СОЮЗ-1989 · Click or move pointer to resume session</span>
    </button>
  )
}
