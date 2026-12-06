import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  handleGuestbookRequest,
  handleGuestbookRequestAsync,
  parseAzureStorageConnection,
  parseReadmeGuestbookRows,
  resetGuestbookRateLimit,
  signAzureTableRequest,
  validateGuestbookEntry,
} from './guestbook-handler.mjs'

describe('serverless guestbook handler', () => {
  beforeEach(() => {
    resetGuestbookRateLimit()
  })

  it('validates author length, role tag length, and note length', () => {
    const bad = validateGuestbookEntry({ author: '   ', badge: 'X'.repeat(40), note: 'hi' })
    assert.equal(bad.ok, false)
    assert.ok(bad.errors.author)
    assert.ok(bad.errors.badge)
    assert.ok(bad.errors.note)

    const good = validateGuestbookEntry({ author: 'Priya', badge: '', note: 'Great DevOps desk!' })
    assert.equal(good.ok, true)
    assert.equal(good.data.badge, 'VISITOR')
  })

  it('returns seeded entries on GET and prepends validated notes on POST', () => {
    const initial = handleGuestbookRequest({ method: 'GET' })
    assert.equal(initial.status, 200)
    assert.ok(Array.isArray(initial.payload.entries))
    assert.ok(initial.payload.entries.length >= 2)

    const created = handleGuestbookRequest({
      method: 'POST',
      body: { author: 'Alex', badge: 'ENGINEER', note: 'Love the System 7 MacTerminal details!' },
      clientIp: '198.51.100.22',
    })
    assert.equal(created.status, 201)
    assert.equal(created.payload.entry.author, 'Alex')
    assert.equal(created.payload.entries[0].note, 'Love the System 7 MacTerminal details!')
  })

  it('rejects unsupported methods with 405 and enforces per-IP rate limiting', () => {
    const methodErr = handleGuestbookRequest({ method: 'DELETE' })
    assert.equal(methodErr.status, 405)

    for (let i = 0; i < 6; i += 1) {
      const ok = handleGuestbookRequest({
        method: 'POST',
        body: { author: 'Tester', badge: 'VISITOR', note: `Checking limit note #${i + 1}` },
        clientIp: '198.51.100.77',
      })
      assert.equal(ok.status, 201)
    }

    const blocked = handleGuestbookRequest({
      method: 'POST',
      body: { author: 'Tester', badge: 'VISITOR', note: 'Should hit the IP limiter.' },
      clientIp: '198.51.100.77',
    })
    assert.equal(blocked.status, 429)
  })

  it('parses Azure Storage connection strings, signs SharedKeyLite headers, and merges README rows asynchronously', async () => {
    const parsed = parseAzureStorageConnection('DefaultEndpointsProtocol=https;AccountName=demoacct;AccountKey=YWJjZGVm;EndpointSuffix=core.windows.net')
    assert.deepEqual(parsed, { accountName: 'demoacct', accountKey: 'YWJjZGVm', endpointSuffix: 'core.windows.net' })

    const sig = signAzureTableRequest({
      accountName: parsed.accountName,
      accountKey: parsed.accountKey,
      dateStr: 'Mon, 07 Dec 2026 00:00:00 GMT',
      resourcePath: '/guestbook()',
    })
    assert.match(sig, /^SharedKeyLite demoacct:.+/)

    const readmeMd = [
      '<!-- GUESTBOOK_START -->',
      '| Visitor | Tag | Message | Date |',
      '| :-- | :-- | :-- | :-- |',
      '| [@gh-guest](https://github.com/gh-guest) | `CLOUD` | Loved the Architecture Map! | 2026-12-07 |',
      '<!-- GUESTBOOK_END -->',
    ].join('\n')
    const rows = parseReadmeGuestbookRows(readmeMd)
    assert.equal(rows.length, 1)
    assert.equal(rows[0].author, '@gh-guest')

    const calls = []
    const fetchMock = async (url, init = {}) => {
      calls.push({ url, method: init.method || 'GET', headers: init.headers || {} })
      if (url.includes('README.md')) return { ok: true, text: async () => readmeMd }
      if (init.method === 'POST') return { ok: true, json: async () => ({}) }
      return {
        ok: true,
        json: async () => ({
          value: [{ RowKey: 'r1', author: 'Azure User', badge: 'SRE', note: 'Table persistence works!', createdAt: '2026-12-07T02:00:00Z' }],
        }),
      }
    }

    const res = await handleGuestbookRequestAsync({
      method: 'GET',
      env: {
        GUESTBOOK_STORAGE_CONNECTION: 'AccountName=demoacct;AccountKey=YWJjZGVm',
        GUESTBOOK_README_URL: 'https://raw.example/README.md',
      },
      fetchImpl: fetchMock,
    })
    assert.equal(res.status, 200)
    assert.equal(res.payload.durable, true)
    assert.ok(res.payload.entries.some((e) => e.author === '@gh-guest'))
    assert.ok(res.payload.entries.some((e) => e.author === 'Azure User'))
    assert.ok(calls.some((c) => c.headers.Authorization?.startsWith('SharedKeyLite demoacct:')))
  })
})
