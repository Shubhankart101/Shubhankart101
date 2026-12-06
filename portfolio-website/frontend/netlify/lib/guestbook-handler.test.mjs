import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { handleGuestbookRequest, resetGuestbookRateLimit, validateGuestbookEntry } from './guestbook-handler.mjs'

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
})
