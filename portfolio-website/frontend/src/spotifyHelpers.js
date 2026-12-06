const SPOTIFY_IFRAME_SCRIPT = 'https://open.spotify.com/embed/iframe-api/v1'
let iframeApiPromise = null

export function loadSpotifyIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No browser window'))
  if (window.SpotifyIframeApi) return Promise.resolve(window.SpotifyIframeApi)
  if (iframeApiPromise) return iframeApiPromise

  iframeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onSpotifyIframeApiReady
    window.onSpotifyIframeApiReady = (IFrameAPI) => {
      window.SpotifyIframeApi = IFrameAPI
      iframeApiPromise = null
      if (typeof previousReady === 'function') previousReady(IFrameAPI)
      resolve(IFrameAPI)
    }

    const existing = document.querySelector(`script[src="${SPOTIFY_IFRAME_SCRIPT}"]`)
    if (existing) {
      existing.addEventListener('load', () => {
        if (!window.SpotifyIframeApi) return
        iframeApiPromise = null
        resolve(window.SpotifyIframeApi)
      }, { once: true })
      existing.addEventListener('error', () => {
        iframeApiPromise = null
        existing.remove()
        reject(new Error('Failed to load Spotify embed SDK'))
      }, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = SPOTIFY_IFRAME_SCRIPT
    script.async = true
    script.onerror = () => {
      iframeApiPromise = null
      script.remove()
      reject(new Error('Failed to load Spotify embed SDK'))
    }
    document.body.appendChild(script)
  })

  return iframeApiPromise
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor(Number(ms || 0) / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function normalizePlayablePlaylist(snapshot) {
  const tracks = []
  const seen = new Set()
  const isLive = Boolean(snapshot?.nowPlaying?.isPlaying && snapshot?.nowPlaying?.track)
  const featured = isLive ? snapshot.nowPlaying.track : snapshot?.lastPlayed

  const appendTrack = (track, tag, badgeText) => {
    const uri = track?.uri || (track?.id ? `spotify:track:${track.id}` : '')
    if (!track || !uri || seen.has(uri)) return
    seen.add(uri)
    tracks.push({ ...track, uri, tag, badgeText })
  }

  if (featured) {
    appendTrack(featured, isLive ? 'NOW' : 'LAST', isLive ? 'NOW LISTENING' : 'LAST PLAYED')
  }
  ;(snapshot?.topTracks || []).forEach((track, index) => {
    appendTrack(track, `#${index + 1}`, 'TOP TRACK')
  })
  return tracks
}

export function resolveInitialTrackIndex(tracks) {
  if (typeof window === 'undefined' || tracks.length === 0) return 0
  const requested = new URLSearchParams(window.location.search).get('track')
  if (!requested) return 0
  const index = tracks.findIndex((item) => item.id === requested || item.uri === requested)
  return index >= 0 ? index : 0
}
