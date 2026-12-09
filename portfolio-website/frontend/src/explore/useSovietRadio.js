import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { sound, sovietRadio } from './sound.js'

// Station listings for the Moscow desk radio ("Маяк"): the boot songs, never the anthem.
const LISTINGS = {
  'KALINKA.WAV': { name: 'Kalinka', artists: 'Russian folk song' },
  'REDCAVALRY.WAV': { name: 'The Red Cavalry', artists: 'Civil War songs' },
  'MYARMY.WAV': { name: 'My Army', artists: 'Army song' },
  'LETSGO.WAV': { name: "Let's Go", artists: 'From Maxime Perepelitsa' },
  'REDARMY.WAV': { name: 'The Red Army Is the Strongest', artists: 'Army song' },
  'PARTISAN.WAV': { name: "Partisan's Song", artists: 'Partisan song' },
  'BELLACIAO.WAV': { name: 'Bella Ciao', artists: 'Partisan song' },
}

export const SOVIET_RADIO_TRACKS = sovietRadio.tracks.map((item) => ({
  ...(LISTINGS[item.title] ?? { name: item.title.replace('.WAV', ''), artists: 'Radio Moscow' }),
  badgeText: 'МАЯК',
  uri: item.src,
}))

// Same shape as useSpotifyRadio, so the desk radio, HUD and captions work with either station.
export function useSovietRadio(active) {
  const state = useSyncExternalStore(sovietRadio.subscribe, sovietRadio.getState, sovietRadio.getState)
  useEffect(() => () => sovietRadio.stop(), [])
  useEffect(() => { if (!active) sovietRadio.stop() }, [active])
  const togglePlay = useCallback(() => {
    sound.blip(state.playing ? 660 : 990)
    sovietRadio.toggle()
  }, [state.playing])
  const tune = useCallback((delta) => {
    sound.tune()
    sovietRadio.tune(delta)
  }, [])
  return {
    soviet: true,
    status: 'ready',
    ready: true,
    preview: false,
    tracks: SOVIET_RADIO_TRACKS,
    index: state.index,
    track: SOVIET_RADIO_TRACKS[state.index] ?? null,
    paused: !state.playing,
    position: state.position,
    duration: state.duration,
    volume: state.volume,
    setVolume: sovietRadio.setVolume,
    togglePlay,
    tune,
  }
}
