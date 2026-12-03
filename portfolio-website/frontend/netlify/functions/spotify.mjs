import {
  fetchSpotifyProfileData,
  renderSpotifyCard,
  serializeSpotifySnapshot,
} from '../lib/spotify-card.mjs'

export default async function handler(req) {
  const url = new URL(req.url)
  const format = url.searchParams.get('format') || 'svg'
  const mode = url.searchParams.get('mode') || 'combined'
  const timeRange = url.searchParams.get('range') || 'short_term'
  const limit = url.searchParams.get('limit') || '5'

  const clientId = process.env.SPOTIFY_CLIENT_ID || ''
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET || ''
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN || ''

  try {
    const data = await fetchSpotifyProfileData({
      clientId,
      clientSecret,
      refreshToken,
      timeRange,
      limit,
    })
    if (format === 'json') {
      return Response.json(serializeSpotifySnapshot(data), {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=60',
        },
      })
    }
    const svg = renderSpotifyCard(data, { mode })
    return new Response(svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
      },
    })
  } catch {
    const fallbackData = {
      configured: true,
      nowPlaying: { isPlaying: false, track: null },
      lastPlayed: null,
      topTracks: [],
      rangeLabel: 'SPOTIFY',
    }
    if (format === 'json') {
      return Response.json(serializeSpotifySnapshot(fallbackData), {
        status: 200,
        headers: {
          'Cache-Control': 'no-cache, max-age=0',
        },
      })
    }
    const fallbackSvg = renderSpotifyCard(fallbackData, { mode })
    return new Response(fallbackSvg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-cache, max-age=0',
      },
    })
  }
}

export const config = {
  path: '/spotify.svg',
}
