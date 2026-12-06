import { useCallback, useEffect, useRef, useState } from 'react'
import { getSpotifyData } from '../api.js'
import { loadSpotifyIframeApi, normalizePlayablePlaylist } from '../spotifyHelpers.js'
import { sound } from './sound.js'

// Spotify playback for the desk radio. Spotify's iFrame player is mounted (invisibly) into `hostRef`
// and driven entirely by the radio's 3D buttons; the radio's LCD renders the state this returns.
export function useSpotifyRadio() {
  const [tracks, setTracks] = useState([])
  const [status, setStatus] = useState('loading')
  const [index, setIndex] = useState(0)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(true)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  const hostRef = useRef(null)
  const controllerRef = useRef(null)
  const pendingPlay = useRef(false)
  const endedRef = useRef(false)
  const rearmTimerRef = useRef(0)
  const advanceRef = useRef(() => {})

  useEffect(() => {
    const controller = new AbortController()
    getSpotifyData({ signal: controller.signal })
      .then((snapshot) => {
        const items = normalizePlayablePlaylist(snapshot)
        setTracks(items)
        setDuration(items[0]?.durationMs ?? 0)
        setStatus(items.length ? 'ready' : 'empty')
      })
      .catch((error) => { if (error.name !== 'AbortError') setStatus('error') })
    return () => controller.abort()
  }, [])

  const firstUri = tracks[0]?.uri
  const [session, setSession] = useState(0)
  const indexRef = useRef(0)
  useEffect(() => { indexRef.current = index }, [index])
  useEffect(() => {
    if (!firstUri || !hostRef.current || controllerRef.current) return undefined
    let cancelled = false
    // Spotify replaces its target node with an iframe, so give it a throwaway child we own.
    const target = document.createElement('div')
    hostRef.current.appendChild(target)
    const startUri = tracks[indexRef.current]?.uri ?? firstUri
    loadSpotifyIframeApi()
      .then((IFrameAPI) => {
        if (cancelled) return
        IFrameAPI.createController(target, { uri: startUri, width: 300, height: 80 }, (embed) => {
          if (cancelled) { embed.destroy?.(); return }
          controllerRef.current = embed
          setReady(true)
          embed.addListener('playback_update', (event) => {
            const data = event?.data ?? {}
            setPaused(Boolean(data.isPaused))
            if (typeof data.position === 'number') setPosition(data.position)
            if (typeof data.duration === 'number' && data.duration > 0) setDuration(data.duration)
            // Like a real station, move on when a track finishes. Previews end without reporting a
            // pause, so the position alone decides; `endedRef` guards against repeated events.
            if (data.duration > 0 && data.position >= data.duration - 400 && !endedRef.current) {
              endedRef.current = true
              advanceRef.current()
            }
          })
          if (pendingPlay.current) { pendingPlay.current = false; embed.play?.() }
        })
      })
      .catch(() => { if (!cancelled) setStatus('error') })
    return () => { cancelled = true }
  }, [firstUri, session]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    window.clearTimeout(rearmTimerRef.current)
    controllerRef.current?.destroy?.()
    controllerRef.current = null
  }, [])

  // Spotify only streams whole tracks to visitors signed in to Spotify in this browser; otherwise
  // it serves a 15–30 s preview, which shows up as a much shorter reported duration.
  const fullLength = tracks[index]?.durationMs ?? 0
  const preview = ready && duration > 0 && fullLength > 0 && duration < fullLength - 5000

  const reconnect = useCallback(() => {
    const wasPlaying = !paused
    controllerRef.current?.destroy?.()
    controllerRef.current = null
    if (hostRef.current) hostRef.current.replaceChildren()
    setReady(false)
    setPosition(0)
    pendingPlay.current = wasPlaying
    setSession((value) => value + 1)
  }, [paused])

  const signIn = useCallback(() => {
    window.open('https://accounts.spotify.com/login', 'spotify-login', 'width=480,height=720')
    // When the visitor comes back from signing in, reload the player so it picks up their session.
    const onReturn = () => { window.removeEventListener('focus', onReturn); reconnect() }
    window.addEventListener('focus', onReturn)
  }, [reconnect])

  const togglePlay = useCallback(() => {
    const embed = controllerRef.current
    sound.blip(paused ? 990 : 660)
    if (!embed) { pendingPlay.current = true; return }
    if (embed.togglePlay) embed.togglePlay()
    else if (paused) embed.play?.()
    else embed.pause?.()
  }, [paused])

  const tune = useCallback((delta, { autoplay } = {}) => {
    if (!tracks.length) return
    sound.tune()
    const next = (index + delta + tracks.length) % tracks.length
    setIndex(next)
    setPosition(0)
    setDuration(tracks[next].durationMs ?? 0)
    const embed = controllerRef.current
    if (!embed) return
    // Re-arm end-of-track detection once the new track has started from the top.
    window.clearTimeout(rearmTimerRef.current)
    rearmTimerRef.current = window.setTimeout(() => { endedRef.current = false }, 1500)
    embed.loadUri(tracks[next].uri)
    if (autoplay || !paused) embed.play?.()
  }, [tracks, index, paused])

  useEffect(() => {
    advanceRef.current = () => tune(1, { autoplay: true })
  }, [tune])

  return { hostRef, status, ready, tracks, index, track: tracks[index] ?? null, paused, position, duration, preview, signIn, togglePlay, tune }
}
