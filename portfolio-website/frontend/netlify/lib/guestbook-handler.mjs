const MAX_ENTRIES = 30
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 6
const postStore = new Map()

const entries = [
  {
    id: 'seed-1',
    author: 'Desk Monitor',
    badge: 'SYSTEM 7',
    note: 'Production is steady. Check out Deploy Ops on the CRT or type neofetch in MacTerminal.',
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'seed-2',
    author: 'ST-FM Radio',
    badge: 'ON REPEAT',
    note: 'Pull a floppy from the orange rack to inspect any featured architecture breakdown.',
    createdAt: '2026-12-02T14:30:00Z',
  },
]

function canPost(ip, now = Date.now()) {
  const key = ip || 'anonymous'
  const recent = (postStore.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    postStore.set(key, recent)
    return false
  }
  recent.push(now)
  postStore.set(key, recent)
  return true
}

export function resetGuestbookRateLimit() {
  postStore.clear()
}

export function validateGuestbookEntry(raw) {
  const payload = raw && typeof raw === 'object' ? raw : {}
  const author = typeof payload.author === 'string' ? payload.author.trim() : ''
  const badge = typeof payload.badge === 'string' ? payload.badge.trim() : ''
  const note = typeof payload.note === 'string' ? payload.note.trim() : ''
  const errors = {}

  if (!author || author.length > 40) errors.author = ['Name must be 1 to 40 characters.']
  if (badge.length > 32) errors.badge = ['Role/Tag must be 32 characters or fewer.']
  if (note.length < 4 || note.length > 180) errors.note = ['Note must be 4 to 180 characters.']

  return { ok: Object.keys(errors).length === 0, errors, data: { author, badge: badge || 'VISITOR', note } }
}

export function handleGuestbookRequest({ method = 'GET', body = null, clientIp = '' }) {
  if (method === 'GET') {
    return { status: 200, payload: { entries: [...entries] } }
  }
  if (method !== 'POST') {
    return { status: 405, payload: { detail: 'Method not allowed.' } }
  }
  if (!canPost(clientIp)) {
    return { status: 429, payload: { detail: 'Too many guestbook notes recently. Try again shortly.' } }
  }
  const checked = validateGuestbookEntry(body)
  if (!checked.ok) {
    return { status: 400, payload: checked.errors }
  }
  const entry = {
    id: `gb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...checked.data,
    createdAt: new Date().toISOString(),
  }
  entries.unshift(entry)
  if (entries.length > MAX_ENTRIES) entries.length = MAX_ENTRIES
  return { status: 201, payload: { entry, entries: [...entries] } }
}
