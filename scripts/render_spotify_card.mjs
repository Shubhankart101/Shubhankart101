import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  fetchSpotifyProfileData,
  renderSpotifyCard,
} from '../portfolio-website/frontend/netlify/lib/spotify-card.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUTPUT_PATH = path.join(ROOT, 'assets', 'spotify-card.svg')

async function main() {
  const skipIfUnconfigured = process.argv.includes('--skip-if-unconfigured')
  const clientId = process.env.SPOTIFY_CLIENT_ID || ''
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || ''
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN || ''

  if (skipIfUnconfigured && (!clientId || !clientSecret || !refreshToken)) {
    console.log('Spotify secrets not configured; keeping existing assets/spotify-card.svg.')
    return
  }

  const data = await fetchSpotifyProfileData({
    clientId,
    clientSecret,
    refreshToken,
    timeRange: process.env.SPOTIFY_TIME_RANGE || 'short_term',
    limit: process.env.SPOTIFY_LIMIT || '5',
  })

  const svg = renderSpotifyCard(data, { mode: 'combined' })
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true })
  const previous = fs.existsSync(OUTPUT_PATH) ? fs.readFileSync(OUTPUT_PATH, 'utf8') : null
  if (previous !== svg) {
    fs.writeFileSync(OUTPUT_PATH, svg, 'utf8')
    console.log(`Updated ${OUTPUT_PATH}`)
  } else {
    console.log('assets/spotify-card.svg is already up to date.')
  }
}

main().catch((error) => {
  console.error(`Spotify card update failed: ${error.message}`)
  process.exitCode = 1
})
