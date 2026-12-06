import { createHmac } from 'node:crypto'

const MAX_ENTRIES = 30
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 6
const README_CACHE_MS = 60 * 1000
const DEFAULT_README_URL = 'https://raw.githubusercontent.com/Shubhankart101/Shubhankart101/main/README.md'

const postStore = new Map()
let readmeCache = { at: 0, entries: [] }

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
  readmeCache = { at: 0, entries: [] }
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

export function parseAzureStorageConnection(connectionString) {
  if (!connectionString || typeof connectionString !== 'string') return null
  const parts = {}
  connectionString.split(';').forEach((segment) => {
    const idx = segment.indexOf('=')
    if (idx > 0) parts[segment.slice(0, idx).trim()] = segment.slice(idx + 1).trim()
  })
  if (!parts.AccountName || !parts.AccountKey) return null
  return {
    accountName: parts.AccountName,
    accountKey: parts.AccountKey,
    endpointSuffix: parts.EndpointSuffix || 'core.windows.net',
  }
}

export function signAzureTableRequest({ accountName, accountKey, dateStr, resourcePath }) {
  const stringToSign = `${dateStr}\n/${accountName}${resourcePath}`
  const sig = createHmac('sha256', Buffer.from(accountKey, 'base64')).update(stringToSign, 'utf8').digest('base64')
  return `SharedKeyLite ${accountName}:${sig}`
}

export function parseReadmeGuestbookRows(markdown) {
  const startToken = '<!-- GUESTBOOK_START -->'
  const endToken = '<!-- GUESTBOOK_END -->'
  if (!markdown || !markdown.includes(startToken) || !markdown.includes(endToken)) return []
  const block = markdown.slice(markdown.indexOf(startToken) + startToken.length, markdown.indexOf(endToken))
  const parsed = []
  for (const line of block.split(/\r?\n/)) {
    if (!line.startsWith('| ') || line.startsWith('| Visitor |') || line.startsWith('| :--')) continue
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim())
    if (cells.length < 4) continue
    const handleMatch = cells[0].match(/\[@?([^\]]+)\]/)
    const author = handleMatch ? handleMatch[1] : cells[0]
    const badge = cells[1].replace(/^`|`$/g, '') || 'GITHUB'
    const note = cells[2]
    const date = cells[3]
    if (!author || !note) continue
    parsed.push({
      id: `gh-${author}-${date}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      author: `@${author}`,
      badge,
      note,
      createdAt: /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00Z` : new Date().toISOString(),
    })
  }
  return parsed
}

function mergeEntries(...lists) {
  const seen = new Set()
  const out = []
  for (const list of lists) {
    for (const item of list) {
      if (!item?.author || !item?.note) continue
      const key = `${item.author.replace(/^@/, '').toLowerCase()}::${item.note.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push(item)
    }
  }
  return out
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, MAX_ENTRIES)
}

async function readTableEntries(cfg, fetchImpl) {
  const dateStr = new Date().toUTCString()
  const auth = signAzureTableRequest({
    accountName: cfg.accountName,
    accountKey: cfg.accountKey,
    dateStr,
    resourcePath: '/guestbook()',
  })
  const url = `https://${cfg.accountName}.table.${cfg.endpointSuffix}/guestbook()?$top=${MAX_ENTRIES}`
  const res = await fetchImpl(url, {
    headers: {
      'x-ms-date': dateStr,
      'x-ms-version': '2020-04-08',
      Accept: 'application/json;odata=nometadata',
      Authorization: auth,
    },
  })
  if (!res.ok) return null
  const json = await res.json().catch(() => null)
  if (!Array.isArray(json?.value)) return null
  return json.value.map((row) => ({
    id: row.RowKey || row.id || `az-${Date.now()}`,
    author: String(row.author || ''),
    badge: String(row.badge || 'VISITOR'),
    note: String(row.note || ''),
    createdAt: String(row.createdAt || ''),
  }))
}

async function writeTableEntry(cfg, entry, fetchImpl) {
  const dateStr = new Date().toUTCString()
  const auth = signAzureTableRequest({
    accountName: cfg.accountName,
    accountKey: cfg.accountKey,
    dateStr,
    resourcePath: '/guestbook',
  })
  const invertedTs = String(9999999999999 - Date.now()).padStart(13, '0')
  const url = `https://${cfg.accountName}.table.${cfg.endpointSuffix}/guestbook`
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'x-ms-date': dateStr,
      'x-ms-version': '2020-04-08',
      Accept: 'application/json;odata=nometadata',
      'Content-Type': 'application/json',
      Authorization: auth,
    },
    body: JSON.stringify({
      PartitionKey: 'guestbook',
      RowKey: `${invertedTs}-${Math.random().toString(36).slice(2, 6)}`,
      author: entry.author,
      badge: entry.badge,
      note: entry.note,
      createdAt: entry.createdAt,
    }),
  })
  return res.ok
}

async function readReadmeEntries(readmeUrl, fetchImpl) {
  if (!readmeUrl || readmeUrl === 'off') return []
  const now = Date.now()
  if (now - readmeCache.at < README_CACHE_MS && readmeCache.entries.length > 0) {
    return readmeCache.entries
  }
  try {
    const res = await fetchImpl(readmeUrl)
    if (!res.ok) return readmeCache.entries
    const text = await res.text()
    const parsed = parseReadmeGuestbookRows(text)
    readmeCache = { at: now, entries: parsed }
    return parsed
  } catch {
    return readmeCache.entries
  }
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

export async function handleGuestbookRequestAsync({
  method = 'GET',
  body = null,
  clientIp = '',
  env = typeof process !== 'undefined' ? process.env : {},
  fetchImpl = fetch,
}) {
  const storageCfg = parseAzureStorageConnection(env?.GUESTBOOK_STORAGE_CONNECTION)
  const readmeUrl = env?.GUESTBOOK_README_URL ?? DEFAULT_README_URL

  if (method === 'GET') {
    const [tableRows, readmeRows] = await Promise.all([
      storageCfg ? readTableEntries(storageCfg, fetchImpl).catch(() => null) : Promise.resolve(null),
      readReadmeEntries(readmeUrl, fetchImpl),
    ])
    const combined = mergeEntries(tableRows || [], entries, readmeRows || [])
    return {
      status: 200,
      payload: {
        entries: combined,
        durable: Boolean(tableRows),
      },
    }
  }

  const syncResult = handleGuestbookRequest({ method, body, clientIp })
  if (syncResult.status !== 201) return syncResult

  let persisted = false
  if (storageCfg) {
    try {
      persisted = await writeTableEntry(storageCfg, syncResult.payload.entry, fetchImpl)
    } catch {
      persisted = false
    }
  }

  const [tableRows, readmeRows] = await Promise.all([
    storageCfg && persisted ? readTableEntries(storageCfg, fetchImpl).catch(() => null) : Promise.resolve(null),
    readReadmeEntries(readmeUrl, fetchImpl),
  ])
  return {
    status: 201,
    payload: {
      entry: syncResult.payload.entry,
      entries: mergeEntries(tableRows || [], syncResult.payload.entries, readmeRows || []),
      durable: persisted,
    },
  }
}
