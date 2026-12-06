import { handleContactRequest } from '../lib/contact-handler.mjs'

export default async function handler(req) {
  if (req.method !== 'POST') {
    return Response.json({ detail: 'Method not allowed.' }, { status: 405 })
  }
  const body = await req.json().catch(() => null)
  const ip = req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || ''
  const result = await handleContactRequest({ body, clientIp: ip })
  return Response.json(result.payload, { status: result.status })
}
