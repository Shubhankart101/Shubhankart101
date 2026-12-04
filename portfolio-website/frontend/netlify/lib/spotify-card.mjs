const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const API_BASE = 'https://api.spotify.com/v1'
const DEFAULT_LIMIT = 5
const MAX_LIMIT = 5
const DEFAULT_PLAYER_URL = 'https://shubhankart101.github.io/Shubhankart101/player.html'
const VALID_RANGES = new Set(['short_term', 'medium_term', 'long_term'])
const RANGE_LABELS = {
  short_term: 'LAST 4 WEEKS',
  medium_term: 'LAST 6 MONTHS',
  long_term: 'ALL TIME',
  recent: 'RECENTLY PLAYED',
}

const SPOTIFY_ICON_PATH =
  'M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm3.669 11.538a.498.498 0 0 1-.686.165c-1.879-1.147-4.243-1.407-7.028-.77a.499.499 0 0 1-.222-.973c3.048-.696 5.662-.397 7.77.892a.5.5 0 0 1 .166.686zm.979-2.178a.624.624 0 0 1-.858.205c-2.15-1.321-5.428-1.704-7.972-.932a.625.625 0 0 1-.362-1.194c2.905-.881 6.517-.454 8.986 1.063a.624.624 0 0 1 .206.858zm.084-2.268C10.154 5.56 5.9 5.419 3.438 6.166a.748.748 0 1 1-.434-1.432c2.825-.857 7.523-.692 10.492 1.07a.747.747 0 0 1-.764 1.288z'

export function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function truncateText(value, maxLength) {
  const normalized = String(value ?? '').replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxLength) return normalized
  return `${normalized.slice(0, Math.max(0, maxLength - 3)).trimEnd()}...`
}

export function formatDuration(durationMs) {
  const totalSeconds = Math.max(0, Math.floor(Number(durationMs || 0) / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

function pickAlbumImage(track) {
  const images = track?.album?.images || []
  if (images.length === 0) return ''
  const preferred = images.find((img) => img.width && img.width <= 120)
  return (preferred || images[images.length - 1]).url || ''
}

function extractTrackId(track) {
  if (track?.id) return String(track.id)
  if (typeof track?.uri === 'string' && track.uri.startsWith('spotify:track:')) {
    return track.uri.slice('spotify:track:'.length)
  }
  const urlMatch = String(track?.external_urls?.spotify || track?.url || '').match(
    /\/track\/([A-Za-z0-9]+)/,
  )
  return urlMatch ? urlMatch[1] : ''
}

function normalizeTrack(track) {
  if (!track) return null
  const artists = (track.artists || [])
    .map((artist) => artist?.name)
    .filter(Boolean)
    .join(', ')
  const id = extractTrackId(track)
  const uri = track.uri || (id ? `spotify:track:${id}` : '')
  return {
    id,
    uri,
    name: track.name || 'Unknown Track',
    artists: artists || 'Unknown Artist',
    album: track.album?.name || '',
    durationMs: Number(track.duration_ms || 0),
    imageUrl: pickAlbumImage(track),
    url: track.external_urls?.spotify || 'https://open.spotify.com',
  }
}

function sanitizeSnapshotTrack(track) {
  if (!track) return null
  const id = extractTrackId(track)
  const uri = track.uri || (id ? `spotify:track:${id}` : '')
  return {
    id,
    uri,
    name: track.name || 'Unknown Track',
    artists: track.artists || 'Unknown Artist',
    album: track.album || '',
    durationMs: Number(track.durationMs || 0),
    imageUrl: track.imageUrl || '',
    url: track.url || 'https://open.spotify.com',
  }
}

export function serializeSpotifySnapshot(data = {}) {
  return {
    configured: Boolean(data.configured),
    rangeLabel: data.rangeLabel || 'LAST 4 WEEKS',
    nowPlaying: {
      isPlaying: Boolean(data.nowPlaying?.isPlaying && data.nowPlaying?.track),
      track: sanitizeSnapshotTrack(data.nowPlaying?.track),
    },
    lastPlayed: sanitizeSnapshotTrack(data.lastPlayed),
    topTracks: (data.topTracks || []).map(sanitizeSnapshotTrack).filter(Boolean),
  }
}

export async function getSpotifyAccessToken(
  { clientId, clientSecret, refreshToken },
  fetchImpl = fetch,
) {
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  })
  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })
  if (!response.ok) {
    throw new Error(`Spotify token request failed (${response.status})`)
  }
  const payload = await response.json()
  if (!payload?.access_token) {
    throw new Error('Spotify token response did not include access_token.')
  }
  return payload.access_token
}

async function spotifyGet(path, accessToken, fetchImpl = fetch) {
  const response = await fetchImpl(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (response.status === 204) return null
  if (!response.ok) {
    throw new Error(`Spotify API error (${response.status}) for ${path}`)
  }
  return response.json()
}

async function fetchImageDataUri(url, fetchImpl = fetch) {
  if (!url) return ''
  try {
    const response = await fetchImpl(url)
    if (!response.ok) return ''
    const contentType = response.headers.get('content-type') || 'image/jpeg'
    const arrayBuffer = await response.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    return `data:${contentType};base64,${base64}`
  } catch {
    return ''
  }
}

export async function fetchSpotifyProfileData(
  { clientId, clientSecret, refreshToken, timeRange = 'short_term', limit = DEFAULT_LIMIT },
  fetchImpl = fetch,
) {
  const safeRange = VALID_RANGES.has(timeRange) ? timeRange : 'short_term'
  const safeLimit = Math.min(MAX_LIMIT, Math.max(1, Number(limit) || DEFAULT_LIMIT))

  if (!clientId || !clientSecret || !refreshToken) {
    return {
      configured: false,
      nowPlaying: { isPlaying: false, track: null },
      lastPlayed: null,
      topTracks: [],
      rangeLabel: RANGE_LABELS[safeRange],
    }
  }

  const accessToken = await getSpotifyAccessToken(
    { clientId, clientSecret, refreshToken },
    fetchImpl,
  )

  const [currentlyPlayingRaw, recentRaw, topRaw] = await Promise.all([
    spotifyGet('/me/player/currently-playing', accessToken, fetchImpl).catch(() => null),
    spotifyGet('/me/player/recently-played?limit=5', accessToken, fetchImpl).catch(() => null),
    spotifyGet(`/me/top/tracks?time_range=${safeRange}&limit=${safeLimit}`, accessToken, fetchImpl).catch(
      () => null,
    ),
  ])

  let topItems = topRaw?.items || []
  let activeRangeLabel = RANGE_LABELS[safeRange]

  if (topItems.length === 0 && safeRange !== 'medium_term') {
    const mediumRaw = await spotifyGet(
      `/me/top/tracks?time_range=medium_term&limit=${safeLimit}`,
      accessToken,
      fetchImpl,
    ).catch(() => null)
    if (mediumRaw?.items?.length) {
      topItems = mediumRaw.items
      activeRangeLabel = RANGE_LABELS.medium_term
    }
  }

  const recentTracks = (recentRaw?.items || [])
    .map((entry) => normalizeTrack(entry?.track))
    .filter(Boolean)

  let topTracks = topItems.slice(0, safeLimit).map(normalizeTrack).filter(Boolean)
  if (topTracks.length === 0 && recentTracks.length > 0) {
    topTracks = recentTracks.slice(0, safeLimit)
    activeRangeLabel = RANGE_LABELS.recent
  }

  const currentTrack =
    currentlyPlayingRaw?.currently_playing_type === 'track'
      ? normalizeTrack(currentlyPlayingRaw.item)
      : null
  const isPlaying = Boolean(currentlyPlayingRaw?.is_playing && currentTrack)

  const imageUrls = new Set(topTracks.map((track) => track.imageUrl).filter(Boolean))
  if (currentTrack?.imageUrl) imageUrls.add(currentTrack.imageUrl)
  if (!isPlaying && recentTracks[0]?.imageUrl) imageUrls.add(recentTracks[0].imageUrl)

  const imageMap = new Map()
  await Promise.all(
    [...imageUrls].map(async (url) => {
      const dataUri = await fetchImageDataUri(url, fetchImpl)
      if (dataUri) imageMap.set(url, dataUri)
    }),
  )

  const attachArt = (track) =>
    track ? { ...track, artDataUri: imageMap.get(track.imageUrl) || '' } : null

  return {
    configured: true,
    nowPlaying: {
      isPlaying,
      progressMs: isPlaying ? Number(currentlyPlayingRaw?.progress_ms || 0) : 0,
      track: attachArt(currentTrack),
    },
    lastPlayed: attachArt(recentTracks[0] || null),
    topTracks: topTracks.map(attachArt),
    rangeLabel: activeRangeLabel,
  }
}

function renderPlaceholderArt(x, y, size) {
  const iconScale = size / 24
  return `<g transform="translate(${x}, ${y})">
    <rect width="${size}" height="${size}" rx="8" fill="#161b22" stroke="#30363d" />
    <g transform="translate(${size * 0.25}, ${size * 0.25}) scale(${iconScale * 0.5})">
      <path d="M9 18V5l12-2v13" stroke="#8b949e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <circle cx="6" cy="18" r="3" stroke="#8b949e" stroke-width="2" fill="none" />
      <circle cx="18" cy="16" r="3" stroke="#8b949e" stroke-width="2" fill="none" />
    </g>
  </g>`
}

function renderArtwork(dataUri, x, y, size, clipId) {
  if (!dataUri) return renderPlaceholderArt(x, y, size)
  return `<g transform="translate(${x}, ${y})">
    <defs><clipPath id="${clipId}"><rect width="${size}" height="${size}" rx="7" /></clipPath></defs>
    <image href="${escapeXml(dataUri)}" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice" />
    <rect width="${size}" height="${size}" rx="7" fill="none" stroke="#30363d" stroke-width="1" />
  </g>`
}

function renderEqualizer(x, y) {
  return `<g transform="translate(${x}, ${y})" aria-hidden="true">
    <rect x="0" y="6" width="3" height="12" rx="1.5" fill="#1DB954">
      <animate attributeName="height" values="6;16;8;14;6" dur="1.1s" repeatCount="indefinite" />
      <animate attributeName="y" values="12;2;10;4;12" dur="1.1s" repeatCount="indefinite" />
    </rect>
    <rect x="6" y="2" width="3" height="16" rx="1.5" fill="#1DB954">
      <animate attributeName="height" values="16;7;15;5;16" dur="0.9s" repeatCount="indefinite" />
      <animate attributeName="y" values="2;11;3;13;2" dur="0.9s" repeatCount="indefinite" />
    </rect>
    <rect x="12" y="8" width="3" height="10" rx="1.5" fill="#1DB954">
      <animate attributeName="height" values="9;16;6;13;9" dur="1.2s" repeatCount="indefinite" />
      <animate attributeName="y" values="9;2;12;5;9" dur="1.2s" repeatCount="indefinite" />
    </rect>
  </g>`
}

export const SPOTIFY_START_MARKER = '<!-- SPOTIFY_CARD_START -->'
export const SPOTIFY_END_MARKER = '<!-- SPOTIFY_CARD_END -->'

function renderPlayCircle(cx, cy) {
  return `<g transform="translate(${cx - 16}, ${cy - 16})" aria-hidden="true">
    <circle cx="16" cy="16" r="16" fill="#1DB954" />
    <path d="M13 10.5L22.5 16L13 21.5V10.5Z" fill="#0d1117" />
  </g>`
}

function renderNowSection(data, width) {
  const { configured, nowPlaying, lastPlayed, topTracks = [] } = data
  const isPlaying = Boolean(nowPlaying?.isPlaying && nowPlaying.track)
  const activeTrack = isPlaying ? nowPlaying.track : lastPlayed

  const headerColor = isPlaying ? '#1DB954' : '#8b949e'
  const headerText = isPlaying ? 'NOW LISTENING ON SPOTIFY' : 'SPOTIFY · NOT LISTENING'
  const pillFill = isPlaying ? '#112c1d' : '#161b22'
  const pillStroke = isPlaying ? '#1DB954' : '#30363d'
  const pillText = isPlaying ? 'LIVE' : 'IDLE'
  const pillColor = isPlaying ? '#1DB954' : '#8b949e'

  let title = 'Not listening right now'
  let subtitle = 'Connect Spotify credentials to show live playback &amp; top tracks'

  const maxTitleChars = width < 520 ? 32 : 36
  const maxSubChars = width < 520 ? 38 : 44

  if (configured) {
    if (isPlaying) {
      title = escapeXml(truncateText(nowPlaying.track.name, maxTitleChars))
      const details = [nowPlaying.track.artists, nowPlaying.track.album].filter(Boolean).join(' · ')
      subtitle = escapeXml(truncateText(details, maxSubChars))
    } else if (lastPlayed) {
      title = 'Not listening right now'
      subtitle = `Last played: ${escapeXml(truncateText(`${lastPlayed.name} — ${lastPlayed.artists}`, maxSubChars - 4))}`
    } else if (topTracks.length > 0) {
      title = 'Not listening right now'
      subtitle = `Play #1: ${escapeXml(truncateText(topTracks[0].name, maxSubChars - 9))}`
    } else {
      title = 'Not listening right now'
      subtitle = 'No active playback or recent tracks found'
    }
  }

  const artMarkup = renderArtwork(
    isPlaying ? activeTrack?.artDataUri : lastPlayed?.artDataUri || topTracks[0]?.artDataUri,
    24,
    46,
    56,
    'now-art-clip',
  )
  const rightGraphic = isPlaying
    ? renderEqualizer(width - 42, 66)
    : configured && (lastPlayed || topTracks.length > 0)
      ? renderPlayCircle(width - 40, 74)
      : ''

  return `<g>
    <g transform="translate(24, 20)">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="#1DB954">
        <path d="${SPOTIFY_ICON_PATH}" />
      </svg>
      <text x="24" y="12.5" fill="${headerColor}" class="section-label">${headerText}</text>
      <g transform="translate(${width - 96}, -2)">
        <rect width="48" height="20" rx="10" fill="${pillFill}" stroke="${pillStroke}" />
        <text x="24" y="13.5" text-anchor="middle" fill="${pillColor}" class="pill">${pillText}</text>
      </g>
    </g>
    ${artMarkup}
    <text x="94" y="69" class="now-title">${title}</text>
    <text x="94" y="91" class="now-sub">${subtitle}</text>
    ${rightGraphic}
  </g>`
}

function renderTopTracksRows(data, startY, width, titleX = 24) {
  const { configured, topTracks = [], rangeLabel } = data
  const rows = []
  rows.push(
    `<text x="${titleX}" y="${startY}" fill="#63b3ed" class="section-label">FEATURED TOP TRACKS</text>`,
    `<text x="${width - 24}" y="${startY}" text-anchor="end" class="meta">${escapeXml(rangeLabel || 'TOP TRACKS')}</text>`,
  )

  if (!configured || topTracks.length === 0) {
    const emptyText = configured
      ? 'No top tracks returned yet from your Spotify listening history.'
      : 'Add SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET &amp; SPOTIFY_REFRESH_TOKEN in Secrets or Netlify.'
    rows.push(`<text x="24" y="${startY + 30}" class="track-sub">${emptyText}</text>`)
    return { markup: rows.join('\n'), endY: startY + 50 }
  }

  topTracks.forEach((track, idx) => {
    const rowY = startY + 18 + idx * 46
    const rank = `#${idx + 1}`
    const art = renderArtwork(track.artDataUri, 52, rowY, 32, `top-art-${idx}`)
    const title = escapeXml(truncateText(track.name, width < 520 ? 33 : 38))
    const artist = escapeXml(truncateText(track.artists, width < 520 ? 38 : 44))
    const duration = formatDuration(track.durationMs)
    rows.push(
      `<g>
        <text x="24" y="${rowY + 20}" class="rank">${rank}</text>
        ${art}
        <text x="96" y="${rowY + 13}" class="track-title">${title}</text>
        <text x="96" y="${rowY + 29}" class="track-sub">${artist}</text>
        <text x="${width - 54}" y="${rowY + 20}" text-anchor="end" class="duration">${duration}</text>
        <circle cx="${width - 33}" cy="${rowY + 16}" r="9" fill="#161b22" stroke="#30363d" />
        <path d="M${width - 35.5} ${rowY + 12}L${width - 28.5} ${rowY + 16}L${width - 35.5} ${rowY + 20}Z" fill="#1DB954" />
      </g>`,
    )
  })

  return { markup: rows.join('\n'), endY: startY + 18 + topTracks.length * 46 + 10 }
}

function buildSvgQueue(data) {
  const { nowPlaying, lastPlayed, topTracks = [] } = data
  const isPlaying = Boolean(nowPlaying?.isPlaying && nowPlaying?.track)
  const featured = isPlaying ? nowPlaying.track : lastPlayed
  const queue = []
  const seen = new Set()

  const pushUnique = (track, rankLabel) => {
    if (!track) return
    const key = track.uri || track.id || track.url || `${track.name}::${track.artists}`
    if (seen.has(key)) return
    seen.add(key)
    queue.push({ ...track, rankLabel })
  }

  if (featured) {
    pushUnique(featured, isPlaying ? 'NOW' : 'LAST')
  }
  topTracks.forEach((track, idx) => {
    pushUnique(track, `#${idx + 1}`)
  })
  return queue.slice(0, 5)
}

function renderControlPill(x, y, w, label, { primary = false } = {}) {
  const fill = primary ? '#1DB954' : '#0b151e'
  const stroke = primary ? '#1DB954' : '#2b3b47'
  const textFill = primary ? '#05140a' : '#e6edf3'
  return `<g transform="translate(${x}, ${y})">
    <rect width="${w}" height="32" rx="3" fill="${fill}" stroke="${stroke}" />
    <text x="${w / 2}" y="20" text-anchor="middle" fill="${textFill}" class="btn-label">${escapeXml(label)}</text>
  </g>`
}

function renderCombinedDeckCard(data) {
  const width = 980
  const height = 382
  const { configured, nowPlaying, lastPlayed, rangeLabel } = data
  const isPlaying = Boolean(nowPlaying?.isPlaying && nowPlaying.track)
  const queue = buildSvgQueue(data)
  const displayTrack = isPlaying ? nowPlaying.track : lastPlayed || queue[0] || null

  const badgeLabel = isPlaying
    ? 'NOW LISTENING ON SPOTIFY'
    : configured && displayTrack
      ? 'LAST PLAYED'
      : 'SPOTIFY · IDLE'
  const badgeW = isPlaying ? 184 : configured && displayTrack ? 96 : 104
  const badgeFill = isPlaying ? '#102c1f' : '#0b151e'
  const badgeStroke = isPlaying ? '#1DB954' : '#2b3b47'
  const badgeTextFill = isPlaying ? '#1DB954' : '#a4b2bd'

  const titleText = displayTrack
    ? escapeXml(truncateText(displayTrack.name, 30))
    : 'Not listening right now'
  const subDetails = displayTrack
    ? [displayTrack.artists, displayTrack.album].filter(Boolean).join(' · ')
    : 'Connect Spotify credentials to show live playback &amp; top tracks'
  const subText = displayTrack ? escapeXml(truncateText(subDetails, 48)) : subDetails

  const durationMs = Number(displayTrack?.durationMs || 0)
  const progressMs = isPlaying ? Number(nowPlaying?.progressMs || 0) : 0
  const ratio =
    durationMs > 0 && progressMs > 0 ? Math.min(1, Math.max(0.04, progressMs / durationMs)) : 0
  const trackBarW = 414
  const filledW = Math.round(trackBarW * ratio)

  const footerHint = isPlaying
    ? 'NOW LISTENING ON SPOTIFY · Click player or controls below to play, pause &amp; seek'
    : lastPlayed
      ? `Not listening right now · Last played: ${escapeXml(truncateText(`${lastPlayed.name} — ${lastPlayed.artists}`, 52))}`
      : 'Click player or controls below to launch Play, Pause &amp; Seek controls'

  const leftDeck = `<g>
    <rect x="14" y="14" width="538" height="354" rx="4" fill="#0e1a24" stroke="#263744" />
    <g transform="translate(34, 28)">
      <rect width="${badgeW}" height="22" rx="2" fill="${badgeFill}" stroke="${badgeStroke}" />
      <text x="${badgeW / 2}" y="14.5" text-anchor="middle" fill="${badgeTextFill}" class="pill">${badgeLabel}</text>
      <text x="498" y="14.5" text-anchor="end" class="meta">${escapeXml(rangeLabel || 'LAST 4 WEEKS')}</text>
    </g>
    ${renderArtwork(displayTrack?.artDataUri, 34, 62, 68, 'deck-art-clip')}
    <text x="118" y="88" class="deck-title">${titleText}</text>
    <text x="118" y="109" class="deck-sub">${subText}</text>
    ${isPlaying ? renderEqualizer(512, 72) : ''}
    <text x="34" y="147" fill="#1DB954" class="open-link">Open in Spotify &#x2197;</text>
    ${renderControlPill(34, 159, 72, '⏮ Prev')}
    ${renderControlPill(114, 159, 54, '-15s')}
    ${renderControlPill(176, 159, 78, isPlaying ? '⏸ Pause' : '▶ Play', { primary: true })}
    ${renderControlPill(262, 159, 54, '+15s')}
    ${renderControlPill(324, 159, 72, 'Next ⏭')}
    <g transform="translate(34, 206)">
      <text x="0" y="4" class="duration">${formatDuration(progressMs)}</text>
      <rect x="38" y="-2" width="${trackBarW}" height="4" rx="2" fill="#3a4956" />
      ${filledW > 0 ? `<rect x="38" y="-2" width="${filledW}" height="4" rx="2" fill="#1DB954" />` : ''}
      <circle cx="${38 + filledW}" cy="0" r="6" fill="#1DB954" />
      <text x="498" y="4" text-anchor="end" class="duration">${formatDuration(durationMs)}</text>
    </g>
    <g>
      <rect x="34" y="224" width="498" height="104" rx="10" fill="#1d2226" stroke="#313a42" />
      ${renderArtwork(displayTrack?.artDataUri, 48, 238, 76, 'embed-art-clip')}
      <g transform="translate(500, 236)">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="#ffffff"><path d="${SPOTIFY_ICON_PATH}" /></svg>
      </g>
      <text x="140" y="258" fill="#ffffff" class="embed-title">${displayTrack ? escapeXml(truncateText(displayTrack.name, 34)) : 'Spotify Player Ready'}</text>
      <text x="140" y="276" fill="#b3b3b3" class="embed-sub">${displayTrack ? escapeXml(truncateText(displayTrack.artists, 40)) : 'Log in at open.spotify.com'}</text>
      <g transform="translate(140, 286)">
        <circle cx="8" cy="8" r="7.5" fill="none" stroke="#d0d7de" stroke-width="1.2" />
        <path d="M8 4.5V11.5M4.5 8H11.5" stroke="#d0d7de" stroke-width="1.4" stroke-linecap="round" />
        <text x="22" y="12" fill="#e6edf3" class="embed-save">Save on Spotify</text>
      </g>
      <rect x="140" y="311" width="298" height="3" rx="1.5" fill="#4f565d" />
      ${filledW > 0 ? `<rect x="140" y="311" width="${Math.round(298 * ratio)}" height="3" rx="1.5" fill="#ffffff" />` : ''}
      <text x="476" y="315" text-anchor="end" class="duration">${formatDuration(durationMs)}</text>
      <circle cx="504" cy="306" r="13" fill="#ffffff" />
      <path d="M500.5 300.5L510 306L500.5 311.5V300.5Z" fill="#1d2226" />
    </g>
    <text x="34" y="352" class="deck-hint">${footerHint}</text>
  </g>`

  const queueRows = []
  if (!configured || queue.length === 0) {
    const emptyText = configured
      ? 'No top tracks returned yet from your Spotify listening history.'
      : 'Add SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET &amp; SPOTIFY_REFRESH_TOKEN in Secrets or Netlify.'
    queueRows.push(`<text x="586" y="84" class="track-sub">${emptyText}</text>`)
  } else {
    queue.forEach((track, idx) => {
      const rowY = 54 + idx * 60
      const active = idx === 0
      const rowFill = active ? '#11232b' : '#0c1720'
      const rowStroke = active ? '#1DB954' : '#243441'
      const rankFill = active ? '#1DB954' : '#8b949e'
      const title = escapeXml(truncateText(track.name, 25))
      const artist = escapeXml(truncateText(track.artists, 29))
      const dur = formatDuration(track.durationMs)
      queueRows.push(`<g>
        <rect x="586" y="${rowY}" width="362" height="54" rx="2" fill="${rowFill}" stroke="${rowStroke}" />
        <text x="606" y="${rowY + 31}" text-anchor="middle" fill="${rankFill}" class="rank">${escapeXml(track.rankLabel)}</text>
        ${renderArtwork(track.artDataUri, 626, rowY + 8, 38, `queue-art-${idx}`)}
        <text x="676" y="${rowY + 23}" class="track-title">${title}</text>
        <text x="676" y="${rowY + 40}" class="track-sub">${artist}</text>
        <text x="934" y="${rowY + 31}" text-anchor="end" class="duration">${dur}</text>
      </g>`)
    })
  }

  const rightQueue = `<g>
    <rect x="568" y="14" width="398" height="354" rx="4" fill="#0e1a24" stroke="#263744" />
    <text x="586" y="39" fill="#9aa9b6" class="section-label">FEATURED ROTATION QUEUE</text>
    <text x="948" y="39" text-anchor="end" fill="#63b3ed" class="pill">FEATURED TOP TRACKS</text>
    ${queueRows.join('\n    ')}
  </g>`

  return {
    width,
    height,
    bodyMarkup: `${leftDeck}\n  ${rightQueue}`,
  }
}

export function renderSpotifyCard(data, { mode = 'combined' } = {}) {
  const safeMode = mode === 'now' || mode === 'top' ? mode : 'combined'
  let width = 495
  let height = 132
  let bodyMarkup = ''

  if (safeMode === 'now') {
    bodyMarkup = renderNowSection(data, width)
    height = 126
  } else if (safeMode === 'top') {
    const header = `<g transform="translate(24, 18)">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="#1DB954"><path d="${SPOTIFY_ICON_PATH}" /></svg>
    </g>`
    const topSection = renderTopTracksRows(data, 31, width, 48)
    bodyMarkup = `${header}\n${topSection.markup}`
    height = topSection.endY + 6
  } else {
    const combined = renderCombinedDeckCard(data)
    width = combined.width
    height = combined.height
    bodyMarkup = combined.bodyMarkup
  }

  const desc = data.nowPlaying?.isPlaying
    ? `Now listening to ${data.nowPlaying.track?.name} by ${data.nowPlaying.track?.artists}`
    : 'Not listening right now'

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="spotify-title spotify-desc">
  <title id="spotify-title">Spotify Activity &amp; Featured Tracks</title>
  <desc id="spotify-desc">${escapeXml(desc)}</desc>
  <style>
    .section-label { font: 700 11px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; letter-spacing: 0.9px; }
    .pill { font: 700 10px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; letter-spacing: 0.6px; }
    .now-title { font: 600 15.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #f0f6fc; }
    .now-sub { font: 400 12.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #9da7b3; }
    .deck-title { font: 700 20px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #f0f6fc; }
    .deck-sub { font: 400 12px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #9da7b3; }
    .deck-hint { font: 400 10.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #8b949e; }
    .open-link { font: 700 11px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .btn-label { font: 700 11.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .embed-title { font: 700 14px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .embed-sub { font: 400 12px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .embed-save { font: 600 11px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .rank { font: 700 11px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; }
    .track-title { font: 600 13px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #e6edf3; }
    .track-sub { font: 400 11.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #8b949e; }
    .duration { font: 500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: #8b949e; }
    .meta { font: 600 10.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #9aa9b6; letter-spacing: 0.6px; }
  </style>
  <rect x="0.5" y="0.5" rx="8" width="${width - 1}" height="${height - 1}" fill="#09121a" stroke="#20303d" />
  ${bodyMarkup}
</svg>
`
}

function buildTrackPlayBadge(label, track) {
  const params = new URLSearchParams({
    label,
    message: truncateText(track.name, 26),
    color: '1DB954',
    labelColor: '0d1117',
    logo: 'spotify',
    logoColor: 'white',
    style: 'flat-square',
  })
  const badgeUrl = `https://img.shields.io/static/v1?${params.toString()}`
  const alt = escapeXml(`Play ${track.name} by ${track.artists} on Spotify`)
  return `<a href="${escapeXml(track.url || 'https://open.spotify.com/')}"><img src="${escapeXml(badgeUrl)}" alt="${alt}" /></a>`
}

function buildPlayerActionBadge(label, message, href, color = '1DB954', alt = '') {
  const params = new URLSearchParams({
    label,
    message,
    color,
    labelColor: '0e1a24',
    logo: 'spotify',
    logoColor: 'white',
    style: 'for-the-badge',
  })
  const badgeUrl = `https://img.shields.io/static/v1?${params.toString()}`
  const safeAlt = escapeXml(alt || `${label} ${message}`)
  return `<a href="${escapeXml(href)}"><img src="${escapeXml(badgeUrl)}" alt="${safeAlt}" /></a>`
}

function buildTrackDeepLink(playerUrl, track) {
  const trackId = extractTrackId(track)
  if (!trackId) return playerUrl
  const [withoutHash, hash] = playerUrl.split('#')
  const base = withoutHash.split('?')[0]
  return `${base}?track=${encodeURIComponent(trackId)}&autoplay=1${hash ? `#${hash}` : ''}`
}

export function renderSpotifyReadmeBlock(
  data,
  { imageSrc = 'assets/spotify-card.svg', playerUrl = DEFAULT_PLAYER_URL } = {},
) {
  const isPlaying = Boolean(data?.nowPlaying?.isPlaying && data.nowPlaying.track)
  const activeTrack = isPlaying ? data.nowPlaying.track : data?.lastPlayed
  const topTracks = data?.topTracks || []
  const queue = buildSvgQueue(data)
  const nextTrack = queue[1] || null

  const [withoutHash, hash] = playerUrl.split('#')
  const base = withoutHash.split('?')[0]
  const autoplayUrl = `${base}?autoplay=1${hash ? `#${hash}` : ''}`
  const deckActions = [
    `  ${buildPlayerActionBadge('▶ Play / Pause', 'Interactive Deck', autoplayUrl, '1DB954', 'Open interactive Spotify player with play, pause, and seek controls')}`,
  ]
  if (nextTrack) {
    deckActions.push(
      `  ${buildPlayerActionBadge('Next ⏭', truncateText(nextTrack.name, 20), buildTrackDeepLink(playerUrl, nextTrack), '263744', `Cue next track ${nextTrack.name} in the interactive player`)}`,
    )
  }

  const trackButtons = []
  if (activeTrack?.url && !topTracks.some((track) => track.url === activeTrack.url)) {
    const label = isPlaying ? '▶ Now' : '▶ Last'
    trackButtons.push(`  ${buildTrackPlayBadge(label, activeTrack)}`)
  }
  topTracks.forEach((track, idx) => {
    trackButtons.push(`  ${buildTrackPlayBadge(`▶ #${idx + 1}`, track)}`)
  })

  const lines = [
    '<p align="center">',
    `  <a href="${escapeXml(playerUrl)}">`,
    `    <img src="${escapeXml(imageSrc)}" alt="Spotify Now Listening and Featured Top Tracks" />`,
    '  </a>',
    '</p>',
    '',
    '<p align="center">',
    ...deckActions,
    '</p>',
  ]

  if (trackButtons.length > 0) {
    lines.push('', '<p align="center">', ...trackButtons, '</p>')
  }

  return lines.join('\n')
}

export function replaceSpotifyReadmeSection(readme, generatedBlock) {
  if (
    readme.split(SPOTIFY_START_MARKER).length - 1 !== 1 ||
    readme.split(SPOTIFY_END_MARKER).length - 1 !== 1
  ) {
    raiseMissingMarkers()
  }
  const start = readme.indexOf(SPOTIFY_START_MARKER) + SPOTIFY_START_MARKER.length
  const end = readme.indexOf(SPOTIFY_END_MARKER)
  if (start >= end) {
    raiseMissingMarkers()
  }
  return `${readme.slice(0, start)}\n${generatedBlock}\n${readme.slice(end)}`
}

function raiseMissingMarkers() {
  throw new Error('README must contain exactly one Spotify card marker pair.')
}
