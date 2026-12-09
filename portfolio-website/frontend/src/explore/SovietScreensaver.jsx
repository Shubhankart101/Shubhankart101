import { useEffect, useRef, useState } from 'react'
import { SOVIET_TELEMETRY_NODES as TELEMETRY_NODES } from './secrets.js'
import { SAVER_MODES, SCREENSAVERS, getScreensaverPref, resolveScreensaver } from './screensaverModes.js'
import { playSaverPlaylist } from './sound.js'
import './SovietScreensaver.css'

function formatIstClock(date) {
  try {
    return `${new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date)} IST`
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
  }
}

const STAR_PALETTE = ['#e8fff0', '#ffd47a', '#9be8ff', '#ff8e72']

function createStarfield(count = 135) {
  let seed = 19890412
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  return Array.from({ length: count }, (_, idx) => {
    const z = 0.08 + rand() * 0.92
    return {
      x: (rand() * 2 - 1) * 1.15,
      y: (rand() * 2 - 1) * 1.15,
      z,
      prevZ: z,
      size: 0.7 + rand() * 1.4,
      color: STAR_PALETTE[idx % STAR_PALETTE.length],
    }
  })
}

function projectSpherePoint(latDeg, lonDeg, lonSpin, tiltX, tiltZ, radius) {
  const lat = (latDeg * Math.PI) / 180
  const lon = (lonDeg * Math.PI) / 180 + lonSpin
  const cosLat = Math.cos(lat)
  const x = cosLat * Math.sin(lon)
  const y = -Math.sin(lat)
  const z = cosLat * Math.cos(lon)

  const cosX = Math.cos(tiltX)
  const sinX = Math.sin(tiltX)
  const y1 = y * cosX - z * sinX
  const z1 = y * sinX + z * cosX

  const cosZ = Math.cos(tiltZ)
  const sinZ = Math.sin(tiltZ)
  const x2 = x * cosZ - y1 * sinZ
  const y2 = x * sinZ + y1 * cosZ

  return {
    px: x2 * radius,
    py: y2 * radius,
    depth: z1,
  }
}

function createScanlinePattern(ctx) {
  try {
    const tile = document.createElement('canvas')
    tile.width = 4
    tile.height = 3
    const tctx = tile.getContext('2d')
    if (!tctx) return null
    tctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
    tctx.fillRect(0, 0, 4, 1)
    return ctx.createPattern(tile, 'repeat')
  } catch {
    return null
  }
}

function CosmosSaver({ fullScreen = false, onWake }) {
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
    let lastTime = start
    let viewW = 640
    let viewH = 458
    const stars = createStarfield(135)
    const scanPattern = createScanlinePattern(ctx)
    const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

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
    const onResize = () => {
      syncSize()
      if (prefersReducedMotion()) {
        window.cancelAnimationFrame(rafId)
        rafId = window.requestAnimationFrame(draw)
      }
    }
    const resizeObs = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null
    resizeObs?.observe(host)
    window.addEventListener('resize', onResize)

    const drawOrbitHalf = (orbitRx, orbitRy, tilt, frontHalf, t, scale) => {
      const steps = 40
      const startAngle = frontHalf ? 0 : Math.PI
      const endAngle = frontHalf ? Math.PI : Math.PI * 2
      const cosT = Math.cos(tilt)
      const sinT = Math.sin(tilt)

      ctx.beginPath()
      for (let i = 0; i <= steps; i += 1) {
        const a = startAngle + ((endAngle - startAngle) * i) / steps
        const lx = Math.cos(a) * orbitRx
        const ly = Math.sin(a) * orbitRy
        const x = lx * cosT - ly * sinT
        const y = lx * sinT + ly * cosT
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = frontHalf ? 'rgba(255, 198, 72, 0.68)' : 'rgba(255, 198, 72, 0.22)'
      ctx.lineWidth = frontHalf ? Math.max(1.3, 1.6 * scale) : Math.max(0.9, 1.1 * scale)
      ctx.stroke()

      // Solar glint sweep arc racing along orbital ring
      const glintCenter = (t * 0.85) % (Math.PI * 2)
      const inHalf = frontHalf ? glintCenter <= Math.PI : glintCenter > Math.PI
      if (inHalf) {
        ctx.beginPath()
        for (let i = -4; i <= 4; i += 1) {
          const a = glintCenter + i * 0.055
          const lx = Math.cos(a) * orbitRx
          const ly = Math.sin(a) * orbitRy
          const x = lx * cosT - ly * sinT
          const y = lx * sinT + ly * cosT
          if (i === -4) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = frontHalf ? 'rgba(255, 245, 196, 0.92)' : 'rgba(255, 224, 140, 0.35)'
        ctx.lineWidth = Math.max(2.2, 2.8 * scale)
        ctx.stroke()
      }
    }

    const drawSputnik = (orbitRx, orbitRy, tilt, satAngle, t, scale, reduced) => {
      const cosT = Math.cos(tilt)
      const sinT = Math.sin(tilt)
      const lx = Math.cos(satAngle) * orbitRx
      const ly = Math.sin(satAngle) * orbitRy
      const sx = lx * cosT - ly * sinT
      const sy = lx * sinT + ly * cosT
      const isFront = Math.sin(satAngle) >= 0

      // Velocity tangent for swept trailing dipole antennas
      const tx = -Math.sin(satAngle) * orbitRx
      const ty = Math.cos(satAngle) * orbitRy
      const vx = tx * cosT - ty * sinT
      const vy = tx * sinT + ty * cosT
      const vLen = Math.hypot(vx, vy) || 1
      const ux = -vx / vLen
      const uy = -vy / vLen

      ctx.save()
      ctx.globalAlpha = isFront ? 1 : 0.45

      // Expanding green CRT radar ping rings
      const pingCycle = reduced ? 0.4 : (t * 0.72) % 1
      for (let p = 0; p < 2; p += 1) {
        const phase = (pingCycle + p * 0.5) % 1
        const ringR = (5 + phase * 30) * scale
        ctx.beginPath()
        ctx.arc(sx, sy, ringR, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(111, 230, 95, ${(1 - phase) * 0.52})`
        ctx.lineWidth = Math.max(1, 1.3 * scale)
        ctx.stroke()
      }

      // Swept whip antennas
      ctx.strokeStyle = '#9cf58f'
      ctx.lineWidth = Math.max(1, 1.2 * scale)
      for (const spread of [-0.42, -0.16, 0.16, 0.42]) {
        const cs = Math.cos(spread)
        const sn = Math.sin(spread)
        const ax = ux * cs - uy * sn
        const ay = ux * sn + uy * cs
        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.lineTo(sx + ax * 16 * scale, sy + ay * 16 * scale)
        ctx.stroke()
      }

      // Sputnik metallic-gold core & crimson pulse beacon
      const bodyR = Math.max(3.8, 4.8 * scale)
      ctx.fillStyle = '#ffd34d'
      ctx.beginPath()
      ctx.arc(sx, sy, bodyR, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#6fe65f'
      ctx.beginPath()
      ctx.arc(sx, sy, bodyR * 0.48, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    const drawGlobe = (cx, cy, globeR, t, scale, reduced) => {
      const lonSpin = reduced ? 0.55 : t * 0.34
      const tiltX = 0.36
      const tiltZ = 0.24

      ctx.save()
      ctx.translate(cx, cy)

      // Atmospheric deep phosphor halo behind wireframe sphere
      const halo = ctx.createRadialGradient(0, 0, globeR * 0.2, 0, 0, globeR * 1.18)
      halo.addColorStop(0, 'rgba(38, 128, 62, 0.24)')
      halo.addColorStop(0.75, 'rgba(111, 230, 95, 0.1)')
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(0, 0, globeR * 1.18, 0, Math.PI * 2)
      ctx.fill()

      // Faint inner constructivist star emblem inside globe core
      ctx.save()
      ctx.rotate(reduced ? 0 : t * 0.2)
      ctx.strokeStyle = 'rgba(255, 198, 72, 0.22)'
      ctx.fillStyle = 'rgba(217, 56, 41, 0.18)'
      ctx.lineWidth = Math.max(1, 1.1 * scale)
      ctx.beginPath()
      for (let i = 0; i < 10; i += 1) {
        const radius = (i % 2 === 0 ? 0.38 : 0.16) * globeR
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

      // Latitude parallels with front/back depth cueing
      const lats = [-60, -30, 0, 30, 60]
      for (const lat of lats) {
        const isEquator = lat === 0
        for (let lon = 0; lon < 360; lon += 12) {
          const p0 = projectSpherePoint(lat, lon, lonSpin, tiltX, tiltZ, globeR)
          const p1 = projectSpherePoint(lat, lon + 12, lonSpin, tiltX, tiltZ, globeR)
          const avgDepth = (p0.depth + p1.depth) * 0.5
          ctx.beginPath()
          ctx.moveTo(p0.px, p0.py)
          ctx.lineTo(p1.px, p1.py)
          if (avgDepth >= 0) {
            ctx.strokeStyle = isEquator ? 'rgba(255, 198, 72, 0.62)' : 'rgba(111, 230, 95, 0.56)'
            ctx.lineWidth = isEquator ? Math.max(1.3, 1.5 * scale) : Math.max(0.85, 1.0 * scale)
          } else {
            ctx.strokeStyle = 'rgba(72, 168, 96, 0.15)'
            ctx.lineWidth = Math.max(0.7, 0.8 * scale)
          }
          ctx.stroke()
        }
      }

      // Longitude meridians with front/back depth cueing
      for (let lon = 0; lon < 360; lon += 30) {
        for (let lat = -78; lat < 78; lat += 12) {
          const p0 = projectSpherePoint(lat, lon, lonSpin, tiltX, tiltZ, globeR)
          const p1 = projectSpherePoint(lat + 12, lon, lonSpin, tiltX, tiltZ, globeR)
          const avgDepth = (p0.depth + p1.depth) * 0.5
          ctx.beginPath()
          ctx.moveTo(p0.px, p0.py)
          ctx.lineTo(p1.px, p1.py)
          if (avgDepth >= 0) {
            ctx.strokeStyle = 'rgba(111, 230, 95, 0.46)'
            ctx.lineWidth = Math.max(0.85, 1.0 * scale)
          } else {
            ctx.strokeStyle = 'rgba(72, 168, 96, 0.13)'
            ctx.lineWidth = Math.max(0.7, 0.8 * scale)
          }
          ctx.stroke()
        }
      }

      // Crisp crimson-gold planetary limb ring
      ctx.strokeStyle = 'rgba(217, 56, 41, 0.78)'
      ctx.lineWidth = Math.max(1.4, 1.7 * scale)
      ctx.beginPath()
      ctx.arc(0, 0, globeR, 0, Math.PI * 2)
      ctx.stroke()

      // Telemetry capital nodes on the rotating globe (Cold War / strategic orbit)
      const projectedNodes = TELEMETRY_NODES.map((node, idx) => ({
        ...node,
        idx,
        ...projectSpherePoint(node.lat, node.lon, lonSpin, tiltX, tiltZ, globeR),
      }))

      // Orbital triangulation links from Moscow across visible capitals
      const msk = projectedNodes[0]
      const frontNodes = projectedNodes.filter((n) => n.depth > 0.04)
      if (frontNodes.length >= 2) {
        ctx.save()
        ctx.setLineDash([3 * scale, 4 * scale])
        ctx.strokeStyle = 'rgba(255, 211, 77, 0.32)'
        ctx.lineWidth = Math.max(0.85, 0.95 * scale)
        for (let i = 1; i < frontNodes.length; i += 1) {
          const a = msk.depth > -0.15 ? msk : frontNodes[i - 1]
          const b = frontNodes[i]
          ctx.beginPath()
          ctx.moveTo(a.px, a.py)
          ctx.lineTo(b.px, b.py)
          ctx.stroke()
        }
        ctx.restore()
      }

      const labelSize = Math.max(7.5, Math.round(9 * scale))
      ctx.font = `700 ${labelSize}px monospace`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'

      for (const node of projectedNodes) {
        if (node.depth <= -0.05) continue
        const alpha = Math.max(0, Math.min(1, (node.depth + 0.05) * 3.2))
        const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.4 + node.idx * 1.4)
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.strokeStyle = node.color
        ctx.lineWidth = Math.max(1, 1.15 * scale)
        ctx.beginPath()
        ctx.arc(node.px, node.py, (3 + pulse * 4.2) * scale, 0, Math.PI * 2)
        ctx.stroke()

        ctx.fillStyle = node.color
        ctx.beginPath()
        ctx.arc(node.px, node.py, Math.max(2, 2.5 * scale), 0, Math.PI * 2)
        ctx.fill()

        const dirX = node.px >= 0 ? 1 : -1
        const reach = (8 + (node.idx % 3) * 4) * scale
        const tagX = node.px + dirX * reach
        const tagY = node.py + (node.dy || -0.5) * 9 * scale
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.moveTo(node.px, node.py)
        ctx.lineTo(tagX, tagY)
        ctx.stroke()

        ctx.textAlign = dirX > 0 ? 'left' : 'right'
        ctx.fillStyle = node.code === 'MSK' ? '#ffc648' : '#f5f2e6'
        ctx.fillText(node.code, tagX + dirX * 2.5 * scale, tagY)
        ctx.restore()
      }

      ctx.restore()
    }

    const draw = (now) => {
      const reduced = prefersReducedMotion()
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const t = Math.max(0, (now - start) / 1000)
      const w = viewW
      const h = viewH
      const minDim = Math.min(w, h)
      const scale = Math.max(0.7, Math.min(minDim / 460, 1.85))
      const cx = w / 2
      const cy = h * 0.43

      // Deep CRT phosphor obsidian backdrop
      const bg = ctx.createRadialGradient(cx, cy, minDim * 0.05, cx, cy, Math.max(w, h) * 0.78)
      bg.addColorStop(0, '#0c180e')
      bg.addColorStop(0.58, '#050906')
      bg.addColorStop(1, '#020302')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // 3D Starfield Warp + Phosphor Trails
      const starSpeed = reduced ? 0 : 0.34
      const spread = Math.max(w, h) * 0.52
      ctx.lineCap = 'round'
      for (const star of stars) {
        star.prevZ = star.z
        if (!reduced) {
          star.z -= starSpeed * dt
          if (star.z <= 0.04) {
            star.z = 1
            star.prevZ = 1
          }
        }
        const sx = cx + (star.x / star.z) * spread
        const sy = cy + (star.y / star.z) * spread
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue
        const px = cx + (star.x / star.prevZ) * spread
        const py = cy + (star.y / star.prevZ) * spread
        const depthFade = Math.max(0.15, Math.min(1, 1 - star.z))

        ctx.globalAlpha = depthFade * 0.85
        ctx.strokeStyle = star.color
        ctx.lineWidth = Math.max(0.7, star.size * depthFade * 1.15)
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(sx, sy)
        ctx.stroke()

        ctx.fillStyle = star.color
        ctx.beginPath()
        ctx.arc(sx, sy, Math.max(0.7, star.size * depthFade * 0.85), 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Constructivist perspective grid
      ctx.strokeStyle = 'rgba(214, 58, 47, 0.14)'
      ctx.lineWidth = 1
      const step = Math.round(38 * scale)
      const driftX = reduced ? 0 : (t * 14 * scale) % step
      const driftY = reduced ? 0 : (t * 8 * scale) % step
      for (let x = driftX; x < w; x += step) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = driftY; y < h; y += step) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }

      // 3D Globe + Tilted Elliptical Orbital Ring + Sputnik + Solar Sweep
      const globeR = Math.min(78 * scale, w * 0.21, h * 0.195)
      const orbitRx = Math.min(globeR * 2.08, w * 0.42)
      const orbitRy = globeR * 0.64
      const orbitTilt = (reduced ? 0 : Math.sin(t * 0.2) * 0.16) - 0.34
      const satAngle = reduced ? 0.8 : t * 1.15
      const satFront = Math.sin(satAngle) >= 0

      ctx.save()
      ctx.translate(cx, cy)
      drawOrbitHalf(orbitRx, orbitRy, orbitTilt, false, t, scale)
      if (!satFront) drawSputnik(orbitRx, orbitRy, orbitTilt, satAngle, t, scale, reduced)
      ctx.restore()

      drawGlobe(cx, cy, globeR, t, scale, reduced)

      ctx.save()
      ctx.translate(cx, cy)
      drawOrbitHalf(orbitRx, orbitRy, orbitTilt, true, t, scale)
      if (satFront) drawSputnik(orbitRx, orbitRy, orbitTilt, satAngle, t, scale, reduced)
      ctx.restore()

      // Rolling CRT horizontal electron-beam sync sweep
      if (!reduced) {
        const syncFrac = ((t * 0.22) % 1.3) - 0.15
        const syncY = syncFrac * h
        const bandH = 38 * scale
        const syncGrad = ctx.createLinearGradient(0, syncY - bandH, 0, syncY + bandH * 0.3)
        syncGrad.addColorStop(0, 'rgba(111, 230, 95, 0)')
        syncGrad.addColorStop(0.72, 'rgba(111, 230, 95, 0.055)')
        syncGrad.addColorStop(0.95, 'rgba(198, 255, 206, 0.12)')
        syncGrad.addColorStop(1, 'rgba(111, 230, 95, 0)')
        ctx.fillStyle = syncGrad
        ctx.fillRect(0, syncY - bandH, w, bandH * 1.3)
      }

      // Vector corner calibration brackets & real-time local clock
      const pad = Math.max(12, Math.round(14 * scale))
      const arm = Math.max(12, Math.round(18 * scale))
      ctx.strokeStyle = 'rgba(255, 198, 72, 0.55)'
      ctx.lineWidth = Math.max(1.2, 1.4 * scale)
      ctx.beginPath()
      // Top-left
      ctx.moveTo(pad, pad + arm)
      ctx.lineTo(pad, pad)
      ctx.lineTo(pad + arm, pad)
      // Top-right
      ctx.moveTo(w - pad - arm, pad)
      ctx.lineTo(w - pad, pad)
      ctx.lineTo(w - pad, pad + arm)
      // Bottom-left
      ctx.moveTo(pad, h - pad - arm)
      ctx.lineTo(pad, h - pad)
      ctx.lineTo(pad + arm, h - pad)
      // Bottom-right
      ctx.moveTo(w - pad - arm, h - pad)
      ctx.lineTo(w - pad, h - pad)
      ctx.lineTo(w - pad, h - pad - arm)
      ctx.stroke()

      const hudSize = Math.max(9.5, Math.min(Math.round(11 * scale), Math.floor(w / 34)))
      ctx.font = `700 ${hudSize}px monospace`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(111, 230, 95, 0.78)'
      ctx.fillText('SYS // CRT-SVGA · 60HZ', pad + 8, pad + 6)

      ctx.textAlign = 'right'
      ctx.fillStyle = 'rgba(255, 198, 72, 0.88)'
      ctx.fillText(formatIstClock(new Date()), w - pad - 8, pad + 6)
      ctx.textBaseline = 'alphabetic'

      // Retro Cyrillic/DevOps telemetry banner (bounded cleanly to viewport width)
      const headlineSize = Math.max(11, Math.min(Math.round(15 * scale), Math.floor(w / 27)))
      const subSize = Math.max(9.5, Math.min(Math.round(11 * scale), Math.floor(w / 37)))
      const bottomPad = Math.max(20, Math.round(24 * scale))

      const activeCapital = TELEMETRY_NODES[Math.abs(Math.floor(t / 2.2)) % TELEMETRY_NODES.length] || TELEMETRY_NODES[0]
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffc648'
      ctx.font = `700 ${headlineSize}px monospace`
      ctx.fillText('ЭВМ «СОЮЗ-1989» · АВТОНОМНЫЙ РЕЖИМ', cx, h - bottomPad - subSize * 3.7)

      ctx.fillStyle = '#6fe65f'
      ctx.font = `600 ${subSize}px monospace`
      const pulseHex = Math.floor(t * 16).toString(16).toUpperCase().padStart(4, '0')
      ctx.fillText(`ВЕКТОР: ${activeCapital.id} · ЦОД-89 · 0x${pulseHex}`, cx, h - bottomPad - subSize * 1.85)

      ctx.fillStyle = '#efeae0'
      ctx.globalAlpha = reduced ? 0.78 : 0.48 + 0.42 * Math.abs(Math.sin(t * 2.1))
      ctx.fillText('CLICK OR PRESS ANY KEY TO WAKE CONSOLE', cx, h - bottomPad)
      ctx.globalAlpha = 1

      // Subtle phosphor scanlines
      if (scanPattern) {
        ctx.fillStyle = scanPattern
        ctx.fillRect(0, 0, w, h)
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)'
        for (let row = 0; row < h; row += 3) {
          ctx.fillRect(0, row, w, 1)
        }
      }

      if (!reduced) rafId = window.requestAnimationFrame(draw)
    }

    rafId = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObs?.disconnect()
      window.removeEventListener('resize', onResize)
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

function ModeSaver({ variant, fullScreen = false, onWake }) {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)
  const mode = SAVER_MODES[variant]
  const meta = SCREENSAVERS.find((item) => item.id === variant)

  useEffect(() => {
    if (!fullScreen) return undefined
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
    let ctx = null
    try { ctx = canvas?.getContext('2d') } catch { return undefined }
    if (!canvas || !host || !ctx) return undefined

    let rafId = 0
    let w = 640
    let h = 437
    let state = null
    const start = performance.now()
    const reduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

    const sync = () => {
      const rect = host.getBoundingClientRect()
      w = Math.max(260, Math.round(rect.width || (fullScreen ? window.innerWidth : 640)))
      h = Math.max(200, Math.round(rect.height || (fullScreen ? window.innerHeight : 437)))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      state = mode.init(w, h)
    }

    const frame = () => {
      const t = reduced() ? 2.4 : (performance.now() - start) / 1000
      mode.draw(ctx, w, h, t, state)
      if (!reduced()) rafId = window.requestAnimationFrame(frame)
    }

    sync()
    const onResize = () => { sync(); if (reduced()) frame() }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null
    observer?.observe(host)
    window.addEventListener('resize', onResize)
    rafId = window.requestAnimationFrame(frame)
    return () => {
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [mode, fullScreen])

  return (
    <button
      ref={hostRef}
      type="button"
      className={fullScreen ? 'soviet-saver is-global' : 's7-screensaver soviet-saver'}
      aria-label={`Soviet CRT ${meta.name} screensaver, click to wake`}
      onClick={() => onWake?.()}
    >
      <canvas ref={canvasRef} className="soviet-saver-canvas" />
      <span className="soviet-saver-scan" aria-hidden="true" />
      <span className="sr-only">{meta.blurb} · Click or move pointer to resume session</span>
    </button>
  )
}

// Uses the screensaver chosen in the Mac's Screen Saver control panel (or a random one when set to shuffle).
// While it runs, the boot songs play back to back; previews pass music={false}.
export function SovietScreensaver({ variant, music = true, ...props }) {
  const [resolved] = useState(() => variant || resolveScreensaver(getScreensaverPref()))
  useEffect(() => (music ? playSaverPlaylist() : undefined), [music])
  return resolved === 'cosmos' ? <CosmosSaver {...props} /> : <ModeSaver variant={resolved} {...props} />
}
