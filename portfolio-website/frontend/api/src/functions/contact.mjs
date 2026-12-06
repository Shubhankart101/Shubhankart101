import { app } from '@azure/functions'
import { handleContactRequest } from '../../netlify/lib/contact-handler.mjs'

app.http('contact', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'contact',
  handler: async (request) => {
    const body = await request.json().catch(() => null)
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-client-ip') || ''
    const result = await handleContactRequest({ body, clientIp: ip })
    return {
      status: result.status,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result.payload),
    }
  },
})
