import { app } from '@azure/functions'
import handler from '../../netlify/functions/spotify.mjs'

// /spotify.svg is rewritten here by staticwebapp.config.json.
app.http('spotify', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'spotify',
  handler: async (request) => {
    const response = await handler(new Request(request.url))
    return {
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    }
  },
})
