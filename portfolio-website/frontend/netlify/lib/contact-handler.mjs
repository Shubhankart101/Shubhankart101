const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 5
const rateStore = new Map()

function pruneAndRecord(ip, now = Date.now()) {
  const key = ip || 'anonymous'
  const recent = (rateStore.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    rateStore.set(key, recent)
    return false
  }
  recent.push(now)
  rateStore.set(key, recent)
  return true
}

export function resetContactRateLimit() {
  rateStore.clear()
}

export function validateContactPayload(raw) {
  const payload = raw && typeof raw === 'object' ? raw : {}
  const name = typeof payload.name === 'string' ? payload.name.trim() : ''
  const email = typeof payload.email === 'string' ? payload.email.trim() : ''
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : ''
  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  const errors = {}

  if (!name) errors.name = ['Name cannot be blank.']
  else if (name.length > 100) errors.name = ['Name must be 100 characters or fewer.']

  if (!email || !EMAIL_RE.test(email) || email.length > 254) {
    errors.email = ['Enter a valid email address.']
  }

  if (subject.length > 150) errors.subject = ['Subject must be 150 characters or fewer.']

  if (message.length < 20) {
    errors.message = ['Message must contain at least 20 non-whitespace characters.']
  } else if (message.length > 5000) {
    errors.message = ['Message must be 5000 characters or fewer.']
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    data: { name, email, subject, message },
  }
}

export async function handleContactRequest({
  body,
  clientIp = '',
  env = process.env,
  fetchImpl = globalThis.fetch,
}) {
  if (!pruneAndRecord(clientIp)) {
    return {
      status: 429,
      payload: { detail: 'Too many messages sent recently. Please try again later.' },
    }
  }

  const checked = validateContactPayload(body)
  if (!checked.ok) {
    return { status: 400, payload: checked.errors }
  }

  const { name, email, subject, message } = checked.data
  const targetEmail = env.CONTACT_TO_EMAIL || 'shubhankar.thapliyal@gmail.com'
  const cleanSubject = subject || `Portfolio message from ${name}`
  const resendKey = env.RESEND_API_KEY || ''
  const webhookUrl = env.CONTACT_WEBHOOK_URL || ''

  if (resendKey && fetchImpl) {
    const res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL || 'Portfolio Contact <onboarding@resend.dev>',
        to: [targetEmail],
        reply_to: email,
        subject: cleanSubject,
        text: `From: ${name} <${email}>\n\n${message}`,
      }),
    })
    if (!res.ok) {
      return { status: 502, payload: { detail: 'Unable to deliver message right now. Please email directly.' } }
    }
    return { status: 201, payload: { id: `msg-${Date.now()}`, status: 'delivered', name, email, subject: cleanSubject } }
  }

  if (webhookUrl && fetchImpl) {
    const res = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `Portfolio message from ${name} (${email})\nSubject: ${cleanSubject}\n\n${message}`,
        name,
        email,
        subject: cleanSubject,
        message,
      }),
    })
    if (!res.ok) {
      return { status: 502, payload: { detail: 'Unable to deliver message right now. Please email directly.' } }
    }
    return { status: 201, payload: { id: `msg-${Date.now()}`, status: 'delivered', name, email, subject: cleanSubject } }
  }

  const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(cleanSubject)}&body=${encodeURIComponent(`${message}\n\n— ${name} (${email})`)}`
  return {
    status: 501,
    payload: {
      code: 'relay_unconfigured',
      mailtoUrl,
      detail: 'Direct relay is unconfigured in static hosting. Opening your email draft instead.',
    },
  }
}
