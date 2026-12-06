import { app } from '@azure/functions'
import { handleGuestbookRequestAsync } from '../../netlify/lib/guestbook-handler.mjs'

app.http('guestbook', {
  methods: ['GET', 'POST'],
  authLevel: 'anonymous',
  route: 'guestbook',
  handler: async (request) => {
    const method = request.method.toUpperCase()
    const body = method === 'POST' ? await request.json().catch(() => null) : null
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-client-ip') || ''
    const result = await handleGuestbookRequestAsync({ method, body, clientIp: ip })
    return {
      status: result.status,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result.payload),
    }
  },
})
