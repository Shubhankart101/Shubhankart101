import { fetchSpotifyProfileData, renderSpotifyCard } from '../lib/spotify-card.mjs'

export default async function handler(req) {
  const url = new URL(req.url)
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
    const svg = renderSpotifyCard(data, { mode })
    return new Response(svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=60, s-maxage=60',
      },
    })
  } catch {
    const fallbackSvg = renderSpotifyCard(
      {
        configured: true,
        nowPlaying: { isPlaying: false, track: null },
        lastPlayed: null,
        topTracks: [],
        rangeLabel: 'SPOTIFY',
      },
      { mode },
    )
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
