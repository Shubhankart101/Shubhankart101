// Cartridge games drawn onto the CRT. Pure state + step functions so they can be unit tested.

export const CARTS = [
  { id: 'snake', title: 'SNAKE', color: '#4f9d5d', blurb: 'A grid that speeds up' },
  { id: 'bricks', title: 'BRICK DEPLOY', color: '#e8505b', blurb: 'Break the monolith' },
  { id: 'ops', title: 'DEPLOY OPS', color: '#e8a33d', blurb: 'Catch releases, dodge outages' },
]

export const SNAKE_COLS = 20
export const SNAKE_ROWS = 15

function placeFood(snake, rand) {
  const free = []
  for (let y = 0; y < SNAKE_ROWS; y += 1) {
    for (let x = 0; x < SNAKE_COLS; x += 1) {
      if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y })
    }
  }
  return free[Math.floor(rand() * free.length)] ?? null
}

export function createSnake(rand = Math.random) {
  const snake = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }]
  return { snake, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, food: placeFood(snake, rand), score: 0, over: false }
}

export function turnSnake(state, dir) {
  if (dir.x === -state.dir.x && dir.y === -state.dir.y) return state
  return { ...state, nextDir: dir }
}

export function stepSnake(state, rand = Math.random) {
  if (state.over) return state
  const dir = state.nextDir
  const head = { x: state.snake[0].x + dir.x, y: state.snake[0].y + dir.y }
  const eats = state.food && head.x === state.food.x && head.y === state.food.y
  const body = eats ? state.snake : state.snake.slice(0, -1)
  const hitsWall = head.x < 0 || head.y < 0 || head.x >= SNAKE_COLS || head.y >= SNAKE_ROWS
  if (hitsWall || body.some((part) => part.x === head.x && part.y === head.y)) return { ...state, dir, over: true }
  const snake = [head, ...body]
  return { ...state, dir, snake, food: eats ? placeFood(snake, rand) : state.food, score: state.score + (eats ? 10 : 0) }
}

export function snakeInterval(score) {
  return Math.max(55, 140 - score * 0.6)
}

// Brick Deploy: a small breakout. Mutable for per-frame updates.
export const BRICK_COLORS = ['#e8505b', '#f3a33d', '#f3d34a', '#5fc46b', '#4aa3e0']

export function createBreakout() {
  const bricks = []
  BRICK_COLORS.forEach((color, row) => {
    for (let col = 0; col < 10; col += 1) bricks.push({ x: 10 + col * 30, y: 34 + row * 12, w: 28, h: 10, color, alive: true })
  })
  return { paddle: { x: 132, w: 56 }, ball: { x: 160, y: 200, vx: 110, vy: -150, stuck: true }, bricks, score: 0, lives: 3, over: false, won: false }
}

export function stepBreakout(state, dt, input) {
  if (state.over) return state
  const { paddle, ball } = state
  paddle.x = Math.min(320 - paddle.w, Math.max(0, paddle.x + (input.right - input.left) * 260 * dt))
  if (ball.stuck) {
    ball.x = paddle.x + paddle.w / 2
    ball.y = 216
    if (input.launch) ball.stuck = false
    return state
  }
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  if (ball.x < 3 || ball.x > 317) { ball.vx *= -1; ball.x = Math.min(317, Math.max(3, ball.x)) }
  if (ball.y < 20) { ball.vy = Math.abs(ball.vy); ball.y = 20 }
  if (ball.vy > 0 && ball.y >= 220 && ball.y <= 228 && ball.x >= paddle.x - 3 && ball.x <= paddle.x + paddle.w + 3) {
    const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)
    ball.vx = hit * 170
    ball.vy = -Math.abs(ball.vy) * 1.02
  }
  for (const brick of state.bricks) {
    if (brick.alive && ball.x > brick.x && ball.x < brick.x + brick.w && ball.y > brick.y && ball.y < brick.y + brick.h) {
      brick.alive = false
      ball.vy *= -1
      state.score += 25
      break
    }
  }
  if (ball.y > 244) {
    state.lives -= 1
    ball.stuck = true
    ball.vx = 110
    ball.vy = -150
    if (state.lives <= 0) state.over = true
  }
  if (state.bricks.every((brick) => !brick.alive)) { state.won = true; state.over = true }
  return state
}

// Deploy Ops: catch green releases (+15) and dodge red P0 outages.
export function createOps() {
  return {
    paddle: { x: 134, w: 52 },
    drops: [],
    spawnIn: 0.45,
    elapsed: 0,
    score: 0,
    lives: 3,
    over: false,
    won: false,
  }
}

export function stepOps(state, dt, input, rand = Math.random) {
  if (state.over) return state
  state.elapsed += dt
  state.paddle.x = Math.min(320 - state.paddle.w, Math.max(0, state.paddle.x + (input.right - input.left) * 260 * dt))

  state.spawnIn -= dt
  if (state.spawnIn <= 0) {
    const hazard = rand() < 0.38
    const speed = 78 + Math.min(95, state.score * 0.25) + rand() * 32
    state.drops.push({
      x: 16 + Math.floor(rand() * 276),
      y: 22,
      w: hazard ? 14 : 12,
      h: hazard ? 14 : 12,
      vy: speed,
      kind: hazard ? 'outage' : 'deploy',
      hit: false,
    })
    state.spawnIn = Math.max(0.32, 0.9 - Math.min(0.45, state.elapsed * 0.01))
  }

  for (const drop of state.drops) {
    drop.y += drop.vy * dt
    const caught =
      !drop.hit &&
      drop.y + drop.h >= 216 &&
      drop.y <= 226 &&
      drop.x + drop.w >= state.paddle.x &&
      drop.x <= state.paddle.x + state.paddle.w

    if (caught) {
      drop.hit = true
      if (drop.kind === 'outage') {
        state.lives -= 1
        if (state.lives <= 0) state.over = true
      } else {
        state.score += 15
      }
    }
  }

  state.drops = state.drops.filter((drop) => !drop.hit && drop.y < 248)
  return state
}
