import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createCanvasTexture,
  markTextureDirty,
  MONO_FONT,
  PIXEL_FONT,
  useCanvasTexture,
  useDesk,
} from './deskHooks.js'
import {
  CARTS,
  createBreakout,
  createOps,
  createSnake,
  SNAKE_COLS,
  SNAKE_ROWS,
  snakeInterval,
  stepBreakout,
  stepOps,
  stepSnake,
  turnSnake,
} from './games.js'
import { Part, Prop, RoundPart } from './kit.jsx'
import { sound } from './sound.js'

const CRT_POSITION = [-0.98, 0, -0.4]
const CONSOLE_POSITION = new THREE.Vector3(-0.84, 0, 0.1)
const HOLDER_POSITION = new THREE.Vector3(-1.18, 0, 0.2)
const HOLDER_ROTATION = -0.5
const W = 320
const H = 240
const now = () => performance.now() / 1000

function readHigh(cart) {
  try { return Number(localStorage.getItem(`desk-high-${cart}`)) || 0 } catch { return 0 }
}
function writeHigh(cart, score) {
  try { localStorage.setItem(`desk-high-${cart}`, String(score)) } catch { /* storage may be blocked */ }
}

function drawScanlines(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,.22)'
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1)
  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85)
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,.55)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, W, H)
}

function centerText(ctx, text, y, size, color, font = PIXEL_FONT) {
  ctx.fillStyle = color
  ctx.font = `700 ${size}px ${font}`
  ctx.textAlign = 'center'
  ctx.fillText(text, W / 2, y)
  ctx.textAlign = 'left'
}

function CRT() {
  const desk = useDesk()
  const canvas = useMemo(() => { const element = document.createElement('canvas'); element.width = W; element.height = H; return element }, [])
  const texture = useMemo(() => { const result = createCanvasTexture(W, H); result.magFilter = THREE.NearestFilter; return result }, [])
  const engine = useRef({ status: 'dvd', cart: null, glitchUntil: 0, game: null, lastStep: 0, keys: { left: 0, right: 0 }, launch: false, dvd: { x: 60, y: 50, vx: 58, vy: 42, hue: 180 }, high: 0 })
  const focused = desk.mode === 'explore' && desk.top === 'crt'

  useEffect(() => () => texture.dispose(), [texture])

  useEffect(() => {
    const state = engine.current
    if (!desk.cart) { state.status = 'dvd'; state.cart = null; return }
    if (state.cart === desk.cart) return
    state.cart = desk.cart
    state.high = readHigh(desk.cart)
    state.status = 'glitch'
    state.glitchUntil = now() + 0.7
  }, [desk.cart])

  useEffect(() => {
    if (!focused && engine.current.status === 'playing') engine.current.status = 'paused'
  }, [focused])

  const { setEscapeHandler, setCrtControl, top: deskTop } = desk

  useEffect(() => {
    setEscapeHandler?.(() => {
      if (deskTop === 'crt' && engine.current.status === 'playing') { engine.current.status = 'paused'; sound.back(); return true }
      return false
    })
  }, [setEscapeHandler, deskTop])

  const lightRef = useRef()
  const dialRefs = useRef([])
  const cartClicks = useRef(0)
  const prevCart = useRef(desk.cart)
  useEffect(() => {
    if (desk.cart && desk.cart !== prevCart.current) cartClicks.current += 1
    prevCart.current = desk.cart
  }, [desk.cart])

  const unlockSecretRef = useRef(desk.unlockSecret)
  useEffect(() => {
    unlockSecretRef.current = desk.unlockSecret
  }, [desk.unlockSecret])

  const startOrPauseGame = () => {
    const state = engine.current
    if (state.status === 'title' || state.status === 'over') {
      state.game = state.cart === 'snake' ? createSnake() : state.cart === 'ops' ? createOps() : createBreakout()
      state.status = 'playing'
      state.lastStep = now()
      sound.startGame?.()
      unlockSecretRef.current?.('arcade')
    } else if (state.status === 'paused') state.status = 'playing'
    else if (state.status === 'playing' && state.cart === 'bricks') state.launch = true
    else if (state.status === 'playing') { state.status = 'paused'; sound.back() }
  }

  useEffect(() => {
    setCrtControl?.({
      pressStart: startOrPauseGame,
      turn(dx, dy) {
        const state = engine.current
        if (state.status === 'playing' && state.cart === 'snake') state.game = turnSnake(state.game, { x: dx, y: dy })
      },
      setPaddle(left, right) {
        engine.current.keys.left = left ? 1 : 0
        engine.current.keys.right = right ? 1 : 0
      },
    })
    return () => setCrtControl?.(null)
  }, [setCrtControl])

  useEffect(() => {
    if (!focused) return undefined
    const directions = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
    const onDown = (event) => {
      const state = engine.current
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
      if (directions[event.code] || event.code === 'Space' || event.code === 'Enter' || event.code === 'KeyP') event.preventDefault()
      if (event.code === 'KeyP') {
        if (state.status === 'playing') { state.status = 'paused'; sound.back() }
        else if (state.status === 'paused') state.status = 'playing'
        return
      }
      if (event.code === 'Space' || event.code === 'Enter') {
        startOrPauseGame()
        return
      }
      const direction = directions[event.code]
      if (!direction || state.status !== 'playing') return
      if (state.cart === 'snake') state.game = turnSnake(state.game, { x: direction[0], y: direction[1] })
      if (state.cart === 'bricks' || state.cart === 'ops') {
        if (direction[0] < 0) state.keys.left = 1
        if (direction[0] > 0) state.keys.right = 1
      }
    }
    const onUp = (event) => {
      if (['ArrowLeft', 'KeyA'].includes(event.code)) engine.current.keys.left = 0
      if (['ArrowRight', 'KeyD'].includes(event.code)) engine.current.keys.right = 0
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp) }
  }, [focused])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const ctx = canvas.getContext('2d')
    const state = engine.current
    const t = now()
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, H)

    if (state.status === 'dvd') {
      const dvd = state.dvd
      dvd.x += dvd.vx * delta
      dvd.y += dvd.vy * delta
      if (dvd.x < 0 || dvd.x > W - 92) { dvd.vx *= -1; dvd.hue = (dvd.hue + 67) % 360 }
      if (dvd.y < 0 || dvd.y > H - 44) { dvd.vy *= -1; dvd.hue = (dvd.hue + 67) % 360 }
      ctx.fillStyle = `hsl(${dvd.hue} 80% 60%)`
      ctx.font = `700 30px ${PIXEL_FONT}`
      ctx.fillText('ST', dvd.x + 4, dvd.y + 28)
      ctx.font = `700 12px ${MONO_FONT}`
      ctx.fillText('NO CART', dvd.x + 2, dvd.y + 42)
    } else if (state.status === 'glitch') {
      for (let row = 0; row < H; row += 4) {
        ctx.fillStyle = `hsl(${Math.random() * 360} 70% ${20 + Math.random() * 50}%)`
        ctx.fillRect(Math.random() * 40 - 20, row, W, 2 + Math.random() * 3)
      }
      if (t > state.glitchUntil) state.status = 'title'
    } else if (state.status === 'title') {
      const cart = CARTS.find((item) => item.id === state.cart)
      centerText(ctx, cart.title, 92, 30, cart.color)
      centerText(ctx, `HIGH ${String(state.high).padStart(6, '0')}`, 124, 12, '#efeae0', MONO_FONT)
      if (Math.floor(t * 2) % 2 === 0) centerText(ctx, 'TAP START / SPACE', 168, 15, '#5fb8b8')
      centerText(ctx, focused ? 'ESC OR BACK TO LEAVE' : 'TAP THE CRT TO PLAY', 214, 10, '#a9a39a', MONO_FONT)
    } else {
      if (state.status === 'playing' && state.cart === 'snake') {
        if (t - state.lastStep > snakeInterval(state.game.score) / 1000) {
          const before = state.game.score
          state.game = stepSnake(state.game)
          state.lastStep = t
          if (state.game.score > before) sound.coin()
          if (state.game.over) { state.status = 'over'; sound.over() }
        }
      }
      if (state.status === 'playing' && state.cart === 'bricks') {
        const before = state.game.score
        const prevVy = state.game.ball.vy
        stepBreakout(state.game, delta, { ...state.keys, launch: state.launch })
        state.launch = false
        if (prevVy > 0 && state.game.ball.vy < 0 && state.game.ball.y > 205) sound.paddle?.()
        if (state.game.score > before) sound.blip(1200)
        if (state.game.over) { state.status = 'over'; sound.over() }
      }
      if (state.status === 'playing' && state.cart === 'ops') {
        const beforeScore = state.game.score
        const beforeLives = state.game.lives
        stepOps(state.game, delta, state.keys)
        if (state.game.score > beforeScore) sound.paddle?.()
        if (state.game.lives < beforeLives) sound.blip(220)
        if (state.game.over) { state.status = 'over'; sound.over() }
      }
      const game = state.game
      if (state.cart === 'snake' && game) {
        const cell = W / SNAKE_COLS
        ctx.strokeStyle = '#123018'
        ctx.strokeRect(0.5, 0.5, W - 1, SNAKE_ROWS * cell - 1)
        if (game.food) { ctx.fillStyle = '#e8505b'; ctx.fillRect(game.food.x * cell + 3, game.food.y * cell + 3, cell - 6, cell - 6) }
        game.snake.forEach((part, index) => { ctx.fillStyle = index === 0 ? '#c8ff9a' : '#6fe65f'; ctx.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2) })
      }
      if (state.cart === 'bricks' && game) {
        game.bricks.forEach((brick) => { if (brick.alive) { ctx.fillStyle = brick.color; ctx.fillRect(brick.x, brick.y, brick.w, brick.h) } })
        ctx.fillStyle = '#efeae0'; ctx.fillRect(game.paddle.x, 222, game.paddle.w, 6)
        ctx.fillStyle = '#fff'; ctx.fillRect(game.ball.x - 3, game.ball.y - 3, 6, 6)
        ctx.fillStyle = '#e8505b'
        for (let life = 0; life < game.lives; life += 1) ctx.fillRect(W - 14 - life * 10, 8, 6, 6)
      }
      if (state.cart === 'ops' && game) {
        game.drops.forEach((drop) => {
          ctx.fillStyle = drop.kind === 'outage' ? '#e8505b' : '#6fe65f'
          ctx.fillRect(drop.x, drop.y, drop.w, drop.h)
          ctx.fillStyle = '#111'
          ctx.font = `700 10px ${MONO_FONT}`
          ctx.fillText(drop.kind === 'outage' ? '!' : '+', drop.x + 3, drop.y + 10)
        })
        ctx.fillStyle = '#e8a33d'
        ctx.fillRect(game.paddle.x, 218, game.paddle.w, 8)
        ctx.fillStyle = '#e8505b'
        for (let life = 0; life < game.lives; life += 1) ctx.fillRect(W - 14 - life * 10, 8, 6, 6)
      }
      if (game) {
        ctx.fillStyle = '#efeae0'; ctx.font = `700 11px ${MONO_FONT}`; ctx.fillText(`SCORE ${String(game.score).padStart(5, '0')}`, 8, 14)
        if (game.score > state.high) { state.high = game.score; writeHigh(state.cart, game.score) }
      }
      if (state.status === 'paused') {
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, W, H)
        centerText(ctx, 'PAUSED', 100, 30, '#f3c77a')
        centerText(ctx, 'TAP START / SPACE', 136, 12, '#efeae0', MONO_FONT)
        centerText(ctx, 'ESC OR BACK: LEAVE', 156, 12, '#efeae0', MONO_FONT)
      }
      if (state.status === 'over') {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H)
        centerText(ctx, game?.won ? 'SHIPPED!' : 'GAME OVER', 104, 28, game?.won ? '#6fe65f' : '#e8505b')
        centerText(ctx, `SCORE ${game?.score ?? 0} · HIGH ${state.high}`, 132, 12, '#efeae0', MONO_FONT)
        if (Math.floor(t * 2) % 2 === 0) centerText(ctx, 'TAP START / SPACE', 168, 14, '#5fb8b8')
      }
    }
    drawScanlines(ctx)
    const dest = texture.image?.getContext?.('2d')
    if (dest) {
      dest.clearRect(0, 0, W, H)
      dest.drawImage(canvas, 0, 0)
    }
    markTextureDirty(texture)

    if (lightRef.current) {
      const flicker = Math.sin(t * 95) * 0.025
      const goal = state.status === 'glitch' ? 0.68 : state.status === 'playing' ? 0.44 + flicker : 0.34
      lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, goal, 16, delta)
    }
    dialRefs.current.forEach((dial, idx) => {
      if (!dial) return
      const goal = idx === 0 ? cartClicks.current * (Math.PI / 3) : (state.status === 'playing' ? 0.45 : -0.25)
      dial.rotation.z = THREE.MathUtils.damp(dial.rotation.z, goal, 14, delta)
    })
  })

  return (
    <group position={CRT_POSITION}>
      <Prop id="crt" name="CRT TV" child enabled={!focused && !['rack', 'shelf', 'radio'].includes(desk.top)} onSelect={() => desk.focus('crt')} hit={[0.44, 0.38, 0.38]} hitAt={[0, 0.19, 0]} bubbleAt={[0, 0.44, 0]}>
        <RoundPart args={[0.42, 0.36, 0.36]} radius={0.03} position={[0, 0.19, 0]} color="#2a2420" roughness={0.5} />
        <Part position={[0, 0.21, 0.181]} geometry={<boxGeometry args={[0.35, 0.27, 0.01]} />} color="#171310" roughness={0.4} />
        <mesh position={[0, 0.21, 0.187]} onClick={focused ? (event) => { event.stopPropagation(); startOrPauseGame() } : undefined}>
          <planeGeometry args={[0.3, 0.225]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {[0.12, 0.15].map((x, idx) => (
          <group key={x} ref={(n) => { dialRefs.current[idx] = n }} position={[x, 0.045, 0.182]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.009, 0.009, 0.01, 12]} />
              <meshStandardMaterial color="#555" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.005, 0.005]}>
              <boxGeometry args={[0.002, 0.008, 0.002]} />
              <meshStandardMaterial color="#e0e6ec" />
            </mesh>
          </group>
        ))}
        <pointLight ref={lightRef} position={[0, 0.21, 0.35]} intensity={0.35} distance={1.2} color="#7fb8ff" />
      </Prop>
    </group>
  )
}

function Cart({ cart, index }) {
  const desk = useDesk()
  const ref = useRef()
  const label = useCanvasTexture(160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = cart.color; ctx.fillRect(14, 14, w - 28, h - 46)
    ctx.fillStyle = '#111'; ctx.font = `700 ${cart.title.length > 6 ? 20 : 28}px ${PIXEL_FONT}`
    cart.title.split(' ').forEach((word, row) => ctx.fillText(word, 22, 50 + row * 26))
    ctx.fillStyle = '#efeae0'; ctx.font = `500 11px ${MONO_FONT}`; ctx.fillText(cart.blurb, 14, h - 14)
  }, [cart.id])
  const materials = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 0.6 })
    return [new THREE.MeshStandardMaterial({ map: label, roughness: 0.6 }), body, body, body, body, body]
  }, [label])
  const home = useMemo(() => {
    const offset = new THREE.Vector3((index - (CARTS.length - 1) / 2) * 0.032, 0.095, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), HOLDER_ROTATION)
    return HOLDER_POSITION.clone().add(offset)
  }, [index])
  const seated = useMemo(() => CONSOLE_POSITION.clone().add(new THREE.Vector3(0, 0.12, -0.02)), [])
  const inserted = desk.cart === cart.id
  const id = `cart:${cart.id}`

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const group = ref.current
    if (!group) return
    const hovered = desk.hovered?.id === id
    const goal = inserted ? seated : home
    group.position.x = THREE.MathUtils.damp(group.position.x, goal.x, 7, delta)
    group.position.z = THREE.MathUtils.damp(group.position.z, goal.z, 7, delta)
    const lift = !inserted && hovered ? 0.05 + Math.sin(clock.elapsedTime * 3.5) * 0.003 : 0
    const travelling = group.position.distanceTo(goal) > 0.02
    group.position.y = THREE.MathUtils.damp(group.position.y, goal.y + lift + (travelling ? 0.09 : 0), 8, delta)
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, inserted ? -Math.PI / 2 : HOLDER_ROTATION, 8, delta)
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, travelling ? 0.18 : 0, 10, delta)
  })

  return (
    <group ref={ref} position={home.toArray()} rotation-y={HOLDER_ROTATION}>
      <Prop id={id} child name={inserted ? `${cart.title} · playing` : `${cart.title} · put it in`} enabled={['games', 'crt'].includes(desk.top) && !inserted} onSelect={() => desk.insertCart(cart.id)} hit={[0.03, 0.12, 0.13]} bubbleAt={[0, 0.1, 0]}>
        <mesh material={materials} castShadow>
          <boxGeometry args={[0.022, 0.12, 0.13]} />
        </mesh>
      </Prop>
    </group>
  )
}

function Console() {
  const desk = useDesk()
  const flapRef = useRef()
  const padRef = useRef()
  const btnRefs = useRef([])
  const powerLedRef = useRef()
  const activeKey = useRef({ tiltX: 0, tiltZ: 0, press: 0 })

  useEffect(() => {
    if (desk.mode !== 'explore' || desk.top !== 'crt') return undefined
    const down = (event) => {
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') activeKey.current.tiltZ = 0.06
      if (event.code === 'ArrowRight' || event.code === 'KeyD') activeKey.current.tiltZ = -0.06
      if (event.code === 'ArrowUp' || event.code === 'KeyW') activeKey.current.tiltX = -0.06
      if (event.code === 'ArrowDown' || event.code === 'KeyS') activeKey.current.tiltX = 0.06
      if (event.code === 'Space' || event.code === 'Enter') activeKey.current.press = 1
    }
    const up = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)) activeKey.current.tiltZ = 0
      if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(event.code)) activeKey.current.tiltX = 0
      if (event.code === 'Space' || event.code === 'Enter') activeKey.current.press = 0
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [desk.mode, desk.top])

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    if (flapRef.current) {
      flapRef.current.rotation.x = THREE.MathUtils.damp(flapRef.current.rotation.x, desk.cart ? -0.92 : 0, 14, delta)
    }
    if (padRef.current) {
      const idleRock = desk.cart ? Math.sin(clock.elapsedTime * 2.2) * 0.015 : 0
      padRef.current.rotation.z = THREE.MathUtils.damp(padRef.current.rotation.z, activeKey.current.tiltZ + idleRock, 18, delta)
      padRef.current.rotation.x = THREE.MathUtils.damp(padRef.current.rotation.x, activeKey.current.tiltX, 18, delta)
    }
    btnRefs.current.forEach((btn, idx) => {
      if (!btn) return
      const pressed = activeKey.current.press && idx === 0 ? 0.0185 : 0.022
      btn.position.y = THREE.MathUtils.damp(btn.position.y, pressed, 28, delta)
    })
    if (powerLedRef.current) {
      powerLedRef.current.emissiveIntensity = desk.cart ? 2.4 + Math.sin(clock.elapsedTime * 4) * 0.4 : 0.5
    }
  })

  return (
    <Prop id="games" name="Games" enabled={desk.top !== 'games'} onSelect={() => desk.focus('games')} position={CONSOLE_POSITION.toArray()} hit={[0.3, 0.09, 0.22]} hitAt={[0, 0.04, 0]} bubbleAt={[0, 0.16, 0]}>
      <RoundPart args={[0.3, 0.07, 0.22]} radius={0.015} position={[0, 0.035, 0]} color="#cfcac2" roughness={0.55} />
      <Part position={[0, 0.072, -0.02]} geometry={<boxGeometry args={[0.16, 0.01, 0.05]} />} color="#8f8a82" />
      <Part position={[0, 0.074, -0.02]} geometry={<boxGeometry args={[0.13, 0.008, 0.02]} />} color="#1d1b19" />
      {/* Hinged cartridge dust flap */}
      <group ref={flapRef} position={[0, 0.079, -0.01]}>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[0.128, 0.004, 0.02]} />
          <meshStandardMaterial color="#7d776e" roughness={0.5} />
        </mesh>
      </group>
      {/* Power status LED */}
      <mesh position={[-0.125, 0.052, 0.111]}>
        <boxGeometry args={[0.012, 0.006, 0.003]} />
        <meshStandardMaterial ref={powerLedRef} color="#ff4747" emissive="#ff3b3b" emissiveIntensity={0.5} />
      </mesh>
      {[-0.08, 0.08].map((x, index) => <Part key={x} position={[x, 0.074, 0.06]} geometry={<boxGeometry args={[0.035, 0.01, 0.022]} />} color={index ? '#7d6aa8' : '#8f8a82'} />)}
      <group ref={padRef} position={[0.2, 0, 0.12]} rotation-y={0.4}>
        <RoundPart args={[0.12, 0.02, 0.05]} radius={0.01} position={[0, 0.01, 0]} color="#cfcac2" />
        {/* Controller D-Pad */}
        <mesh position={[-0.032, 0.022, 0]}><boxGeometry args={[0.024, 0.005, 0.008]} /><meshStandardMaterial color="#2a2926" /></mesh>
        <mesh position={[-0.032, 0.022, 0]}><boxGeometry args={[0.008, 0.005, 0.024]} /><meshStandardMaterial color="#2a2926" /></mesh>
        {['#c8402f', '#4f9d5d', '#3a6ea5', '#e8a33d'].map((color, index) => (
          <mesh
            key={color}
            ref={(n) => { btnRefs.current[index] = n }}
            position={[0.03 + (index % 2) * 0.014, 0.022, -0.008 + Math.floor(index / 2) * 0.014]}
          >
            <cylinderGeometry args={[0.005, 0.005, 0.004, 10]} />
            <meshStandardMaterial color={color} />
          </mesh>
        ))}
      </group>
    </Prop>
  )
}

export function GameCorner() {
  return (
    <group>
      <CRT />
      <Console />
      <group position={HOLDER_POSITION.toArray()} rotation-y={HOLDER_ROTATION}>
        <Part position={[0, 0.025, 0]} geometry={<boxGeometry args={[0.13, 0.05, 0.15]} />} color="#e9e3d1" roughness={0.6} />
      </group>
      {CARTS.map((cart, index) => <Cart key={cart.id} cart={cart} index={index} />)}
    </group>
  )
}
