import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import handler from '../functions/spotify.mjs'
import {
  SPOTIFY_END_MARKER,
  SPOTIFY_START_MARKER,
  fetchSpotifyProfileData,
  formatDuration,
  renderSpotifyCard,
  renderSpotifyReadmeBlock,
  replaceSpotifyReadmeSection,
  serializeSpotifySnapshot,
  truncateText,
} from './spotify-card.mjs'

function makeJsonResponse(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function makeTrack(id, name, artist, durationMs = 210000) {
  return {
    id,
    name,
    duration_ms: durationMs,
    artists: [{ name: artist }],
    album: {
      name: `${name} Album`,
      images: [{ width: 64, url: `https://img.example/${id}.jpg` }],
    },
    external_urls: { spotify: `https://open.spotify.com/track/${id}` },
  }
}

describe('spotify-card helper and Netlify function', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('formats durations and truncates long labels cleanly', () => {
    assert.equal(formatDuration(225000), '3:45')
    assert.equal(formatDuration(62000), '1:02')
    assert.equal(truncateText('Short title', 20), 'Short title')
    assert.equal(truncateText('A very long track title that overflows', 16), 'A very long t...')
  })

  it('renders unconfigured fallback without throwing', async () => {
    const data = await fetchSpotifyProfileData({
      clientId: '',
      clientSecret: '',
      refreshToken: '',
    })
    const svg = renderSpotifyCard(data)

    assert.equal(data.configured, false)
    assert.match(svg, /Not listening right now/)
    assert.match(svg, /SPOTIFY_CLIENT_ID/)
  })

  it('fetches live playback, top tracks, and base64 album artwork', async () => {
    const nowTrack = makeTrack('now1', 'Midnight Deployment', 'Cloud Runners', 195000)
    const top1 = makeTrack('t1', 'Pipeline Dreams', 'Terraformers', 240000)
    const top2 = makeTrack('t2', 'Zero Downtime', 'Kubernetes Quartet', 183000)

    const mockFetch = async (url) => {
      if (url === 'https://accounts.spotify.com/api/token') {
        return makeJsonResponse({ access_token: 'mock-access-token' })
      }
      if (url.endsWith('/me/player/currently-playing')) {
        return makeJsonResponse({
          is_playing: true,
          currently_playing_type: 'track',
          item: nowTrack,
        })
      }
      if (url.includes('/me/player/recently-played')) {
        return makeJsonResponse({ items: [{ track: top1 }] })
      }
      if (url.includes('/me/top/tracks')) {
        return makeJsonResponse({ items: [top1, top2] })
      }
      if (url.startsWith('https://img.example/')) {
        return new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { 'Content-Type': 'image/jpeg' },
        })
      }
      throw new Error(`Unexpected URL: ${url}`)
    }

    const data = await fetchSpotifyProfileData(
      { clientId: 'id', clientSecret: 'sec', refreshToken: 'ref' },
      mockFetch,
    )
    const svg = renderSpotifyCard(data, { mode: 'combined' })

    assert.equal(data.nowPlaying.isPlaying, true)
    assert.equal(data.topTracks.length, 2)
    assert.equal(data.nowPlaying.track.id, 'now1')
    assert.equal(data.nowPlaying.track.uri, 'spotify:track:now1')
    assert.match(svg, /width="980"/)
    assert.match(svg, /NOW LISTENING ON SPOTIFY/)
    assert.match(svg, /FEATURED ROTATION QUEUE/)
    assert.match(svg, /Save on Spotify/)
    assert.match(svg, /⏸ Pause/)
    assert.match(svg, /Midnight Deployment/)
    assert.match(svg, /Pipeline Dreams/)
    assert.match(svg, /3:03/)
    assert.match(svg, /data:image\/jpeg;base64,/)

    const snapshot = serializeSpotifySnapshot(data)
    assert.equal(snapshot.configured, true)
    assert.equal(snapshot.nowPlaying.track.uri, 'spotify:track:now1')
    assert.equal('artDataUri' in snapshot.nowPlaying.track, false)
    assert.equal(snapshot.topTracks[0].id, 't1')
  })

  it('renders Not listening right now with last played subtitle when Spotify returns 204', async () => {
    const recentTrack = makeTrack('rec1', 'Quiet Night Commit', 'Solo Dev', 201000)

    const mockFetch = async (url) => {
      if (url === 'https://accounts.spotify.com/api/token') {
        return makeJsonResponse({ access_token: 'mock-access-token' })
      }
      if (url.endsWith('/me/player/currently-playing')) {
        return new Response(null, { status: 204 })
      }
      if (url.includes('/me/player/recently-played')) {
        return makeJsonResponse({ items: [{ track: recentTrack }] })
      }
      if (url.includes('/me/top/tracks')) {
        return makeJsonResponse({ items: [] })
      }
      if (url.startsWith('https://img.example/')) {
        return new Response(new Uint8Array([1, 2]), {
          status: 200,
          headers: { 'Content-Type': 'image/jpeg' },
        })
      }
      throw new Error(`Unexpected URL: ${url}`)
    }

    const data = await fetchSpotifyProfileData(
      { clientId: 'id', clientSecret: 'sec', refreshToken: 'ref' },
      mockFetch,
    )
    const svgCombined = renderSpotifyCard(data, { mode: 'combined' })
    const svgNow = renderSpotifyCard(data, { mode: 'now' })
    const svgTop = renderSpotifyCard(data, { mode: 'top' })

    assert.equal(data.nowPlaying.isPlaying, false)
    assert.equal(data.rangeLabel, 'RECENTLY PLAYED')
    assert.match(svgCombined, /Not listening right now/)
    assert.match(svgCombined, /Last played: Quiet Night Commit/)
    assert.match(svgNow, /width="495"/)
    assert.match(svgTop, /FEATURED TOP TRACKS/)
  })

  it('serves valid SVG from Netlify handler when env vars are unset', async () => {
    delete process.env.SPOTIFY_CLIENT_ID
    delete process.env.SPOTIFY_CLIENT_SECRET
    delete process.env.SPOTIFY_REFRESH_TOKEN

    const response = await handler(new Request('https://example.netlify.app/spotify.svg'))
    const text = await response.text()

    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'image/svg+xml; charset=utf-8')
    assert.match(text, /<svg /)
    assert.match(text, /Not listening right now/)

    const jsonResponse = await handler(
      new Request('https://example.netlify.app/spotify.svg?format=json'),
    )
    const jsonPayload = await jsonResponse.json()
    assert.equal(jsonResponse.status, 200)
    assert.equal(jsonPayload.configured, false)
    assert.deepEqual(jsonPayload.topTracks, [])
  })

  it('builds playable README track buttons and updates marker section cleanly', () => {
    const t1 = { name: 'Simple Man', artists: 'Lynyrd Skynyrd', url: 'https://open.spotify.com/track/1' }
    const t2 = { name: 'Hukum - Thalaivar Alappara', artists: 'Anirudh', url: 'https://open.spotify.com/track/2' }
    const block = renderSpotifyReadmeBlock({
      configured: true,
      nowPlaying: { isPlaying: false, track: null },
      lastPlayed: null,
      topTracks: [t1, t2],
    })

    assert.match(block, /href="https:\/\/shubhankart101\.github\.io\/Shubhankart101\/player\.html"/)
    assert.match(block, /href="https:\/\/shubhankart101\.github\.io\/Shubhankart101\/player\.html\?autoplay=1"/)
    assert.match(block, /href="https:\/\/shubhankart101\.github\.io\/Shubhankart101\/player\.html\?track=2&amp;autoplay=1"/)
    assert.match(block, /href="https:\/\/open\.spotify\.com\/track\/1"/)
    assert.match(block, /href="https:\/\/open\.spotify\.com\/track\/2"/)
    assert.match(block, /img\.shields\.io\/static\/v1/)
    assert.match(block, /Play Simple Man by Lynyrd Skynyrd on Spotify/)

    const updated = replaceSpotifyReadmeSection(
      `Before\n${SPOTIFY_START_MARKER}\nold\n${SPOTIFY_END_MARKER}\nAfter`,
      block,
    )
    assert.match(updated, /Before/)
    assert.match(updated, /After/)
    assert.doesNotMatch(updated, /\nold\n/)

    assert.throws(() => replaceSpotifyReadmeSection('missing markers', block))
  })
})
