import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Disc3,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
} from 'lucide-react'
import { getSpotifyData } from './api.js'
import {
  formatClock,
  loadSpotifyIframeApi,
  normalizePlayablePlaylist,
  resolveInitialTrackIndex,
} from './spotifyHelpers.js'

export default function SpotifyPlayer() {
  const [playlist, setPlaylist] = useState([])
  const [rangeLabel, setRangeLabel] = useState('LAST 4 WEEKS')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [embedReady, setEmbedReady] = useState(false)
  const [sdkError, setSdkError] = useState('')
  const [isPaused, setIsPaused] = useState(true)
  const [positionMs, setPositionMs] = useState(0)
  const [durationMs, setDurationMs] = useState(0)
  const [scrubSec, setScrubSec] = useState(null)

  const embedHostRef = useRef(null)
  const controllerRef = useRef(null)
  const mountedUriRef = useRef('')
  const playlistRef = useRef([])
  const activeIndexRef = useRef(0)
  const expectedUriRef = useRef('')
  const pendingPlayRef = useRef(false)
  const draggingRef = useRef(false)
  const scrubSecRef = useRef(null)
  const scrubCleanupRef = useRef(null)

  useEffect(() => {
    playlistRef.current = playlist
    activeIndexRef.current = activeIndex
  }, [playlist, activeIndex])

  useEffect(() => () => scrubCleanupRef.current?.(), [])

  useEffect(() => {
    const controller = new AbortController()
    getSpotifyData({ signal: controller.signal })
      .then((snapshot) => {
        const items = normalizePlayablePlaylist(snapshot)
        const startIdx = resolveInitialTrackIndex(items)
        if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autoplay') === '1') {
          pendingPlayRef.current = true
        }
        setPlaylist(items)
        setActiveIndex(startIdx)
        setRangeLabel(snapshot?.rangeLabel || 'LAST 4 WEEKS')
        setDurationMs(items[startIdx]?.durationMs || 0)
        setLoadError('')
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setLoadError(error?.message || 'Spotify rotation is temporarily unavailable.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const initialTrack = playlist[activeIndex]
  const initialUri = initialTrack?.uri || ''
  const initialDurationMs = initialTrack?.durationMs || 0

  useEffect(() => {
    const host = embedHostRef.current
    if (!host || !initialUri || controllerRef.current || mountedUriRef.current) return undefined

    let cancelled = false
    const frameParent = host.parentElement
    mountedUriRef.current = initialUri

    loadSpotifyIframeApi()
      .then((IFrameAPI) => {
        if (cancelled || !embedHostRef.current || controllerRef.current) return
        IFrameAPI.createController(
          embedHostRef.current,
          { uri: initialUri, width: '100%', height: 152, theme: 'dark' },
          (EmbedController) => {
            if (cancelled) {
              EmbedController.destroy?.()
              return
            }
            controllerRef.current = EmbedController
            frameParent?.querySelector('iframe')?.setAttribute('title', 'Spotify player')
            setEmbedReady(true)
            setDurationMs((prev) => prev || initialDurationMs)
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false
              EmbedController.play?.()
            }
            EmbedController.addListener('playback_update', (event) => {
              const data = event?.data || {}
              setIsPaused(Boolean(data.isPaused))
              if (typeof data.position === 'number') setPositionMs(data.position)
              if (typeof data.duration === 'number' && data.duration > 0) setDurationMs(data.duration)
              if (data.playingURI) {
                if (expectedUriRef.current && data.playingURI !== expectedUriRef.current) return
                if (data.playingURI === expectedUriRef.current) expectedUriRef.current = ''
                const match = playlistRef.current.findIndex((item) => item.uri === data.playingURI)
                if (match >= 0 && match !== activeIndexRef.current) {
                  setActiveIndex(match)
                }
              }
            })
          },
        )
      })
      .catch((error) => {
        mountedUriRef.current = ''
        if (!cancelled) {
          setSdkError(error?.message || 'Spotify embedded player could not load in this browser.')
        }
      })

    return () => {
      cancelled = true
      if (!controllerRef.current) mountedUriRef.current = ''
    }
  }, [initialUri, initialDurationMs])

  useEffect(() => {
    return () => {
      controllerRef.current?.destroy?.()
      controllerRef.current = null
      mountedUriRef.current = ''
    }
  }, [])

  const activeTrack = playlist[activeIndex] || null
  const effectiveDurationMs = durationMs || activeTrack?.durationMs || 0
  const maxSec = Math.max(1, Math.floor(effectiveDurationMs / 1000))
  const currentSec = scrubSec ?? Math.min(maxSec, Math.max(0, Math.floor(positionMs / 1000)))
  const displayedMs = scrubSec !== null ? scrubSec * 1000 : positionMs

  function selectTrack(index, shouldPlay = true) {
    if (!playlist.length) return
    const nextIdx = ((index % playlist.length) + playlist.length) % playlist.length
    const nextTrack = playlist[nextIdx]
    setActiveIndex(nextIdx)
    setPositionMs(0)
    setScrubSec(null)
    setDurationMs(nextTrack.durationMs || 0)
    setIsPaused(!shouldPlay)
    expectedUriRef.current = nextTrack.uri || ''

    if (controllerRef.current && nextTrack.uri) {
      controllerRef.current.loadUri(nextTrack.uri)
      if (shouldPlay) controllerRef.current.play?.()
    } else {
      pendingPlayRef.current = shouldPlay
    }
  }

  function handlePlayPause() {
    const controller = controllerRef.current
    if (!controller) return
    if (typeof controller.togglePlay === 'function') {
      controller.togglePlay()
    } else if (isPaused) {
      controller.play?.()
    } else {
      controller.pause?.()
    }
  }

  function commitSeek(targetSec) {
    const clamped = Math.min(maxSec, Math.max(0, Math.floor(Number(targetSec) || 0)))
    setPositionMs(clamped * 1000)
    setScrubSec(null)
    controllerRef.current?.seek(clamped)
  }

  return (
    <section className="spotify-section section-wrap" id="spotify" aria-labelledby="spotify-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SECTION 06 / MUSIC</p>
          <h2 id="spotify-title">Soundtrack in the loop.</h2>
        </div>
        <p className="section-aside">
          Play, pause, seek across any track, or switch songs from your featured Spotify rotation right here.
        </p>
      </div>

      {loading && <p className="spotify-message">Loading Spotify rotation...</p>}

      {!loading && loadError && <p className="spotify-message" role="status">{loadError}</p>}

      {!loading && !loadError && playlist.length === 0 && (
        <p className="spotify-message">
          Spotify tracks sync automatically when credentials are active. Check back after the next workflow run or{' '}
          <a className="text-link" href="https://open.spotify.com/" target="_blank" rel="noreferrer">
            open Spotify <ArrowUpRight size={15} />
          </a>
        </p>
      )}

      {!loading && playlist.length > 0 && activeTrack && (
        <div className="spotify-grid">
          <div className="spotify-deck mac-window" data-title="now-playing.app">
            <div className="spotify-meta-row">
              <span className={`spotify-badge${activeTrack.badgeText === 'NOW LISTENING' ? '' : ' is-idle'}`}>
                <Disc3 size={14} /> {activeTrack.badgeText}
              </span>
              <span className="spotify-range">{rangeLabel}</span>
            </div>

            <div className="spotify-current">
              {activeTrack.imageUrl ? (
                <img className="spotify-cover" src={activeTrack.imageUrl} alt={`${activeTrack.name} cover`} />
              ) : (
                <div className="spotify-cover spotify-cover-fallback" aria-hidden="true">♪</div>
              )}
              <div>
                <h3 className="spotify-track-title">{activeTrack.name}</h3>
                <p className="spotify-track-meta">
                  {[activeTrack.artists, activeTrack.album].filter(Boolean).join(' · ') || 'Spotify'}
                </p>
              </div>
              <a
                className="spotify-ext text-link"
                href={activeTrack.url || 'https://open.spotify.com/'}
                target="_blank"
                rel="noreferrer"
              >
                Open in Spotify <ArrowUpRight size={15} />
              </a>
            </div>

            <div className="spotify-transport" role="group" aria-label="Spotify playback controls">
              <button
                type="button"
                className="spotify-btn"
                onClick={() => selectTrack(activeIndex - 1, true)}
                disabled={playlist.length < 2}
                aria-label="Previous track"
              >
                <SkipBack size={15} /> Prev
              </button>
              <button
                type="button"
                className="spotify-btn"
                onClick={() => commitSeek(Math.floor(positionMs / 1000) - 15)}
                disabled={!embedReady}
                aria-label="Rewind 15 seconds"
              >
                <RotateCcw size={15} /> -15s
              </button>
              <button
                type="button"
                className="spotify-btn is-primary"
                onClick={handlePlayPause}
                disabled={!embedReady}
                aria-label={isPaused ? 'Play track' : 'Pause track'}
              >
                {isPaused ? <><Play size={15} /> Play</> : <><Pause size={15} /> Pause</>}
              </button>
              <button
                type="button"
                className="spotify-btn"
                onClick={() => commitSeek(Math.floor(positionMs / 1000) + 15)}
                disabled={!embedReady}
                aria-label="Forward 15 seconds"
              >
                +15s <RotateCw size={15} />
              </button>
              <button
                type="button"
                className="spotify-btn"
                onClick={() => selectTrack(activeIndex + 1, true)}
                disabled={playlist.length < 2}
                aria-label="Next track"
              >
                Next <SkipForward size={15} />
              </button>
            </div>

            <div className="spotify-scrubber">
              <span>{formatClock(displayedMs)}</span>
              <input
                type="range"
                min={0}
                max={maxSec}
                step={1}
                value={currentSec}
                disabled={!embedReady}
                aria-label="Seek track position"
                onPointerDown={() => {
                  draggingRef.current = true
                  scrubCleanupRef.current?.()
                  const finishScrub = () => {
                    scrubCleanupRef.current?.()
                    if (draggingRef.current && scrubSecRef.current !== null) {
                      commitSeek(scrubSecRef.current)
                    }
                    draggingRef.current = false
                    scrubSecRef.current = null
                  }
                  window.addEventListener('pointerup', finishScrub, { once: true })
                  window.addEventListener('pointercancel', finishScrub, { once: true })
                  scrubCleanupRef.current = () => {
                    window.removeEventListener('pointerup', finishScrub)
                    window.removeEventListener('pointercancel', finishScrub)
                    scrubCleanupRef.current = null
                  }
                }}
                onPointerUp={() => {
                  scrubCleanupRef.current?.()
                  if (draggingRef.current && scrubSecRef.current !== null) {
                    commitSeek(scrubSecRef.current)
                  }
                  draggingRef.current = false
                  scrubSecRef.current = null
                }}
                onPointerCancel={() => {
                  scrubCleanupRef.current?.()
                  draggingRef.current = false
                  scrubSecRef.current = null
                  setScrubSec(null)
                }}
                onChange={(event) => {
                  const nextSec = Number(event.target.value)
                  if (draggingRef.current) {
                    scrubSecRef.current = nextSec
                    setScrubSec(nextSec)
                  } else {
                    commitSeek(nextSec)
                  }
                }}
              />
              <span>{formatClock(effectiveDurationMs)}</span>
            </div>

            <div className="spotify-embed-frame">
              <div ref={embedHostRef} data-testid="spotify-iframe-host" />
            </div>

            <p className="spotify-hint">
              {sdkError || 'Sign in to Spotify in your browser for full-length playback, or use preview controls directly above.'}
            </p>
          </div>

          <aside className="spotify-queue mac-window" data-title="on-repeat.list" aria-label="Featured Spotify tracks">
            <h3 className="spotify-queue-title">Featured Rotation Queue</h3>
            <ul className="spotify-list">
              {playlist.map((track, idx) => (
                <li key={track.uri || `${track.name}-${idx}`}>
                  <button
                    type="button"
                    className={`spotify-item-btn${idx === activeIndex ? ' is-active' : ''}`}
                    aria-current={idx === activeIndex ? 'true' : undefined}
                    onClick={() => selectTrack(idx, true)}
                  >
                    <span className="spotify-item-rank">{track.tag}</span>
                    {track.imageUrl ? (
                      <img className="spotify-item-thumb" src={track.imageUrl} alt="" />
                    ) : (
                      <span className="spotify-item-thumb spotify-item-fallback" aria-hidden="true">♪</span>
                    )}
                    <span className="spotify-item-text">
                      <strong>{track.name}</strong>
                      <span>{track.artists}</span>
                    </span>
                    <span className="spotify-item-dur">{formatClock(track.durationMs)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </section>
  )
}
