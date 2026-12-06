import { handleGuestbookRequestAsync } from '../lib/guestbook-handler.mjs'

export default async function handler(req) {
  const method = req.method.toUpperCase()
  const body = method === 'POST' ? await req.json().catch(() => null) : null
  const ip = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || ''
  const result = await handleGuestbookRequestAsync({ method, body, clientIp: ip })
  return Response.json(result.payload, { status: result.status })
}
