// The Azure Function reuses the Netlify Spotify handler. Static Web Apps only uploads this api/
// folder, so copy the shared sources in before deploying (they are git-ignored here).
import { cpSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const files = [
  'functions/spotify.mjs',
  'lib/spotify-card.mjs',
  'functions/contact.mjs',
  'lib/contact-handler.mjs',
  'functions/guestbook.mjs',
  'lib/guestbook-handler.mjs',
]

for (const file of files) {
  const target = join(here, 'netlify', file)
  mkdirSync(dirname(target), { recursive: true })
  cpSync(join(here, '..', 'netlify', file), target)
}
console.log(`Synced ${files.length} shared files into api/netlify`)
