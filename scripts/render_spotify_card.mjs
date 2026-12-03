import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  fetchSpotifyProfileData,
  renderSpotifyCard,
  renderSpotifyReadmeBlock,
  replaceSpotifyReadmeSection,
} from '../portfolio-website/frontend/netlify/lib/spotify-card.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUTPUT_PATH = path.join(ROOT, 'assets', 'spotify-card.svg')
const README_PATH = path.join(ROOT, 'README.md')

function writeIfChanged(filePath, content) {
  const previous = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
  if (previous !== content) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, content, 'utf8')
    return true
  }
  return false
}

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
  const svgUpdated = writeIfChanged(OUTPUT_PATH, svg)

  let readmeUpdated = false
  if (fs.existsSync(README_PATH)) {
    const readme = fs.readFileSync(README_PATH, 'utf8')
    const block = renderSpotifyReadmeBlock(data)
    const updatedReadme = replaceSpotifyReadmeSection(readme, block)
    readmeUpdated = writeIfChanged(README_PATH, updatedReadme)
  }

  console.log(`Spotify SVG updated: ${svgUpdated}; README updated: ${readmeUpdated}.`)
}

main().catch((error) => {
  console.error(`Spotify card update failed: ${error.message}`)
  process.exitCode = 1
})
