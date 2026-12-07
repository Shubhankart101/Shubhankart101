import { useEffect, useRef } from 'react'
import { getEnvironmentProfile } from '../explore/secrets.js'

function drawCoworkerSilhouette(ctx, x, y, scale, person, t, litColor) {
  const walk = person.walking
  const stride = walk ? Math.sin(t * 5.2 + person.phase) * 3.5 * scale : 0
  const bob = walk ? Math.abs(Math.sin(t * 5.2 + person.phase)) * 1.4 * scale : 0
  const px = x
  const py = y - bob

  ctx.save()
  ctx.fillStyle = litColor
  // Head
  ctx.beginPath()
  ctx.arc(px, py - 24 * scale, 4.2 * scale, 0, Math.PI * 2)
  ctx.fill()

  if (person.gender === 'female') {
    // Hair: ponytail / bob silhouette
    if (person.hair === 'ponytail') {
      const sway = Math.sin(t * 4 + person.phase) * 1.8 * scale
      ctx.beginPath()
      ctx.moveTo(px - 3 * scale * person.dir, py - 25 * scale)
      ctx.quadraticCurveTo(px - 10 * scale * person.dir + sway, py - 22 * scale, px - 9 * scale * person.dir + sway, py - 14 * scale)
      ctx.lineWidth = 3.2 * scale
      ctx.strokeStyle = litColor
      ctx.stroke()
    } else if (person.hair === 'bun') {
      ctx.beginPath()
      ctx.arc(px - 3.8 * scale * person.dir, py - 26.5 * scale, 2.6 * scale, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.arc(px, py - 23 * scale, 5.2 * scale, Math.PI * 0.95, Math.PI * 2.05)
      ctx.fill()
    }
    // Fitted torso + skirt or tailored slacks
    ctx.beginPath()
    ctx.moveTo(px - 4.5 * scale, py - 19 * scale)
    ctx.lineTo(px + 4.5 * scale, py - 19 * scale)
    ctx.lineTo(px + (person.skirt ? 6.8 : 4.2) * scale, py - 8 * scale)
    ctx.lineTo(px - (person.skirt ? 6.8 : 4.2) * scale, py - 8 * scale)
    ctx.closePath()
    ctx.fill()
  } else {
    // Broad shoulder torso
    ctx.fillRect(px - 5.2 * scale, py - 19.5 * scale, 10.4 * scale, 11.5 * scale)
  }

  // Legs
  ctx.lineWidth = 2.6 * scale
  ctx.strokeStyle = litColor
  ctx.beginPath()
  ctx.moveTo(px - 2 * scale, py - 8.5 * scale)
  ctx.lineTo(px - 2 * scale + stride, py)
  ctx.moveTo(px + 2 * scale, py - 8.5 * scale)
  ctx.lineTo(px + 2 * scale - stride, py)
  ctx.stroke()
  ctx.restore()
}

const SKYLINE_TOWERS = [
  { x: 0.04, w: 0.06, h: 0.36 },
  { x: 0.11, w: 0.05, h: 0.48 },
  { x: 0.17, w: 0.08, h: 0.31 },
  { x: 0.27, w: 0.055, h: 0.56 },
  { x: 0.34, w: 0.075, h: 0.41 },
  { x: 0.62, w: 0.07, h: 0.44 },
  { x: 0.71, w: 0.06, h: 0.53 },
  { x: 0.79, w: 0.08, h: 0.35 },
  { x: 0.89, w: 0.07, h: 0.45 },
]

const COWORKERS = [
  { id: 'maya', gender: 'female', hair: 'ponytail', skirt: true, walking: true, dir: 1, base: 0.16, speed: 0.022, minOcc: 2, phase: 0.4 },
  { id: 'alex', gender: 'male', hair: 'short', skirt: false, walking: true, dir: -1, base: 0.72, speed: -0.02, minOcc: 2, phase: 1.9 },
  { id: 'priya', gender: 'female', hair: 'bob', skirt: false, walking: false, dir: 1, base: 0.31, speed: 0, minOcc: 3, phase: 2.7 },
  { id: 'rohan', gender: 'male', hair: 'short', skirt: false, walking: false, dir: -1, base: 0.66, speed: 0, minOcc: 3, phase: 3.4 },
  { id: 'elena', gender: 'female', hair: 'bun', skirt: true, walking: true, dir: 1, base: 0.48, speed: 0.016, minOcc: 1, phase: 4.1 },
]

export default function LegacyAtmosphereBackdrop({ timePeriod = 'day', weather = 'clear' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof canvas.getContext !== 'function') return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx || typeof ctx.createLinearGradient !== 'function') return undefined

    let rafId = 0
    let stopped = false
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const env = getEnvironmentProfile(timePeriod, weather)

    const drops = Array.from({ length: 90 }, (_, idx) => ({
      x: ((idx * 97) % 100) / 100,
      y: ((idx * 53) % 100) / 100,
      speed: 0.55 + ((idx % 7) * 0.11),
      size: 1.5 + (idx % 3),
    }))
    const stars = Array.from({ length: 48 }, (_, idx) => ({
      x: ((idx * 73 + 11) % 100) / 100,
      y: ((idx * 37 + 7) % 52) / 100,
      phase: idx * 0.7,
      r: idx % 4 === 0 ? 1.8 : 1.1,
    }))

    const resize = () => {
      const rect = canvas.getBoundingClientRect?.()
      const w = Math.max(320, Math.round(rect?.width || window.innerWidth || 1200))
      const h = Math.max(240, Math.round(rect?.height || 540))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }
    resize()
    window.addEventListener('resize', resize)

    const start = performance.now()
    const render = (now) => {
      if (stopped) return
      const w = canvas.width
      const h = canvas.height
      const t = Math.max(0, (now - start) / 1000)

      // 1. Dynamic time-of-day sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, env.sky.top)
      sky.addColorStop(0.46, env.sky.mid)
      sky.addColorStop(0.84, env.sky.bottom)
      sky.addColorStop(1, '#0b1219')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      // 2. Stars on clear night / dusk
      if (env.sky.starsOpacity > 0.05) {
        for (const s of stars) {
          const twinkle = reduced ? 0.75 : 0.45 + 0.55 * Math.sin(t * 2.1 + s.phase)
          ctx.fillStyle = `rgba(235, 244, 255, ${(env.sky.starsOpacity * twinkle * 0.85).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // 3. Sun or Moon + Horizon glow
      if (env.sky.celestOpacity > 0.1) {
        const cx = timePeriod === 'morning' ? w * 0.18 : timePeriod === 'dusk' ? w * 0.24 : w * 0.82
        const cy = timePeriod === 'dusk' ? h * 0.34 : timePeriod === 'morning' ? h * 0.28 : h * 0.22
        const radius = Math.min(w, h) * (env.sky.isMoon ? 0.055 : 0.07)
        const aura = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 4.2)
        aura.addColorStop(0, env.sky.sunOrMoonColor)
        aura.addColorStop(0.35, `${env.sky.horizonGlow}66`)
        aura.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.save()
        ctx.globalAlpha = env.sky.celestOpacity * 0.85
        ctx.fillStyle = aura
        ctx.beginPath()
        ctx.arc(cx, cy, radius * 4.2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = env.sky.sunOrMoonColor
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // 4. City Skyline Towers + lit office windows
      ctx.fillStyle = env.skyline.spireColor
      for (const b of SKYLINE_TOWERS) {
        const bx = b.x * w
        const bw = b.w * w
        const bh = b.h * h
        const by = h - bh
        ctx.fillRect(bx, by, bw, bh)
        if (env.skyline.windowGlowRatio > 0.2) {
          ctx.fillStyle = `rgba(255, 218, 130, ${(env.skyline.windowGlowRatio * 0.32).toFixed(2)})`
          for (let wy = by + 12; wy < h - 42; wy += 16) {
            for (let wx = bx + 6; wx < bx + bw - 8; wx += 12) {
              if (((Math.round(wx + wy)) % 3) === 0) ctx.fillRect(wx, wy, 5, 7)
            }
          }
          ctx.fillStyle = env.skyline.spireColor
        }
      }

      // 5. Lower office floor glass band + animated mixed-gender coworkers
      const floorY = h - 18
      ctx.fillStyle = timePeriod === 'night' ? 'rgba(18, 30, 52, 0.55)' : 'rgba(20, 38, 60, 0.38)'
      ctx.fillRect(0, floorY - 38, w, 56)

      const visiblePeople = COWORKERS.filter((p) => env.crowd.occupancy >= p.minOcc)
      const figColor = timePeriod === 'night' ? 'rgba(198, 224, 255, 0.65)' : 'rgba(232, 245, 255, 0.72)'
      for (const p of visiblePeople) {
        const travel = reduced || !p.walking ? 0 : ((t * p.speed) % 1)
        let normX = p.base + travel
        if (normX > 0.96) normX -= 0.9
        if (normX < 0.04) normX += 0.9
        drawCoworkerSilhouette(ctx, normX * w, floorY, 1.05, p, t, figColor)
      }

      // 6. Real-time Rain / Storm / Snow Weather FX
      if (weather === 'storm' && !reduced) {
        const flashPhase = (t * 0.42) % 6.0
        if (flashPhase < 0.18) {
          ctx.fillStyle = 'rgba(218, 236, 255, 0.22)'
          ctx.fillRect(0, 0, w, h)
        }
      }

      if (weather === 'rain' || weather === 'storm') {
        const count = weather === 'storm' ? drops.length : 55
        ctx.strokeStyle = weather === 'storm' ? 'rgba(186, 224, 255, 0.55)' : 'rgba(180, 220, 255, 0.42)'
        ctx.lineWidth = weather === 'storm' ? 1.6 : 1.2
        ctx.beginPath()
        for (let i = 0; i < count; i += 1) {
          const d = drops[i]
          const dy = ((d.y + t * d.speed) % 1) * h
          const dx = ((d.x - t * d.speed * 0.18 + 10) % 1) * w
          ctx.moveTo(dx, dy)
          ctx.lineTo(dx - 5, dy + 16)
        }
        ctx.stroke()
      } else if (weather === 'snow') {
        ctx.fillStyle = 'rgba(244, 250, 255, 0.78)'
        for (let i = 0; i < 65; i += 1) {
          const d = drops[i]
          const dy = ((d.y + t * d.speed * 0.16) % 1) * h
          const dx = (((d.x + Math.sin(t * 0.9 + d.speed * 6) * 0.02) + 1) % 1) * w
          ctx.beginPath()
          ctx.arc(dx, dy, d.size, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Readability vignette so foreground hero copy remains razor-sharp in every shift
      const overlay = ctx.createLinearGradient(0, 0, 0, h)
      overlay.addColorStop(0, timePeriod === 'day' ? 'rgba(9, 22, 38, 0.52)' : 'rgba(8, 14, 24, 0.56)')
      overlay.addColorStop(0.65, timePeriod === 'day' ? 'rgba(11, 24, 40, 0.62)' : 'rgba(8, 14, 24, 0.68)')
      overlay.addColorStop(1, '#0b1219')
      ctx.fillStyle = overlay
      ctx.fillRect(0, 0, w, h)

      if (!reduced) rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)
    return () => {
      stopped = true
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [timePeriod, weather])

  return (
    <canvas
      ref={canvasRef}
      className="legacy-atmosphere-canvas"
      aria-hidden="true"
      data-period={timePeriod}
      data-weather={weather}
    />
  )
}
