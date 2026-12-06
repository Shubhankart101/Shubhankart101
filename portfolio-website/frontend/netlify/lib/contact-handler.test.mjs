import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { handleContactRequest, resetContactRateLimit, validateContactPayload } from './contact-handler.mjs'

describe('serverless contact handler', () => {
  beforeEach(() => {
    resetContactRateLimit()
  })

  it('validates blank names, invalid emails, and short messages', () => {
    const result = validateContactPayload({ name: '   ', email: 'not-an-email', message: 'too short' })
    assert.equal(result.ok, false)
    assert.ok(result.errors.name)
    assert.ok(result.errors.email)
    assert.ok(result.errors.message)
  })

  it('delivers via webhook when CONTACT_WEBHOOK_URL is configured', async () => {
    let calledUrl = ''
    const fetchImpl = async (url) => {
      calledUrl = url
      return { ok: true, status: 200 }
    }
    const res = await handleContactRequest({
      body: {
        name: 'Alex',
        email: 'alex@example.com',
        subject: 'Platform architecture',
        message: 'We would love to collaborate on our Azure platform pipelines.',
      },
      clientIp: '198.51.100.10',
      env: { CONTACT_WEBHOOK_URL: 'https://hooks.example.test/webhook' },
      fetchImpl,
    })
    assert.equal(res.status, 201)
    assert.equal(res.payload.status, 'delivered')
    assert.equal(calledUrl, 'https://hooks.example.test/webhook')
  })

  it('returns mailto fallback details when static relay env vars are unset', async () => {
    const res = await handleContactRequest({
      body: {
        name: 'Alex',
        email: 'alex@example.com',
        subject: 'Inquiry',
        message: 'Looking for help hardening Terraform modules and Azure CI/CD.',
      },
      clientIp: '198.51.100.11',
      env: {},
    })
    assert.equal(res.status, 501)
    assert.equal(res.payload.code, 'relay_unconfigured')
    assert.match(res.payload.mailtoUrl, /^mailto:shubhankar\.thapliyal@gmail\.com\?/)
  })

  it('enforces per-IP rate limiting cleanly', async () => {
    const payload = {
      name: 'Alex',
      email: 'alex@example.com',
      message: 'Checking rate limit thresholds cleanly with a valid message body.',
    }
    for (let i = 0; i < 5; i += 1) {
      const ok = await handleContactRequest({ body: payload, clientIp: '198.51.100.99', env: {} })
      assert.notEqual(ok.status, 429)
    }
    const blocked = await handleContactRequest({ body: payload, clientIp: '198.51.100.99', env: {} })
    assert.equal(blocked.status, 429)
  })
})
