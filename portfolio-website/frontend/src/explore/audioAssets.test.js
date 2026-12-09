import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MOSCOW_POSTERS } from './moscowScene.js'

const audioDir = join(process.cwd(), 'public', 'audio')
const source = readFileSync(join(process.cwd(), 'src', 'explore', 'sound.js'), 'utf8')
const referenced = [...new Set([...source.matchAll(/'\/audio\/([\w.-]+\.mp3)'/g)].map((m) => m[1]))]
const onDisk = readdirSync(audioDir).filter((name) => name.endsWith('.mp3'))

describe('audio assets', () => {
  it('ships every file the sound engine references', () => {
    expect(referenced.length).toBeGreaterThan(10)
    referenced.forEach((name) => expect(existsSync(join(audioDir, name)), name).toBe(true))
  })

  it('has no orphaned mp3 files', () => {
    expect(onDisk.filter((name) => !referenced.includes(name))).toEqual([])
  })

  it('credits every outdoor bed', () => {
    const credits = readFileSync(join(audioDir, 'CREDITS.md'), 'utf8')
    onDisk.filter((name) => /^(ambience|song|moscow)-/.test(name)).forEach((name) => expect(credits).toContain(name))
  })

  it('keeps the ambient and cue loops small, since they download on every visit that turns sound on', () => {
    const MB = 1024 * 1024
    // Boot songs and the anthem stream on demand during boot/log-on, not with the ambient loops.
    // Moscow loops replace the New York ones only after switching city, so they get their own budget.
    const heavy = (name) => ['kalinka.mp3', 'anthem.mp3'].includes(name) || name.startsWith('song-') || name.startsWith('moscow-')
    const size = (name) => statSync(join(audioDir, name)).size
    const loops = onDisk.filter((name) => !heavy(name))
    const total = loops.reduce((sum, name) => sum + size(name), 0)
    expect(total).toBeLessThan(6 * MB)
    loops.forEach((name) => expect(size(name), name).toBeLessThan(1.5 * MB))
    const moscow = onDisk.filter((name) => name.startsWith('moscow-'))
    expect(moscow.length).toBeGreaterThan(5)
    expect(moscow.reduce((sum, name) => sum + size(name), 0)).toBeLessThan(2.5 * MB)
    moscow.forEach((name) => expect(size(name), name).toBeLessThan(1 * MB))
  })
})

describe('Moscow poster assets', () => {
  const posterDir = join(process.cwd(), 'public')
  const files = Object.values(MOSCOW_POSTERS).map((poster) => poster.file)

  it('ships every poster the Moscow office hangs, small enough to stream in after the switch', () => {
    expect(files.length).toBe(6)
    files.forEach((file) => {
      expect(existsSync(join(posterDir, file)), file).toBe(true)
      expect(statSync(join(posterDir, file)).size, file).toBeLessThan(60 * 1024)
    })
  })

  it('has no orphaned poster images', () => {
    const onDiskPosters = readdirSync(join(posterDir, 'posters')).map((name) => `posters/${name}`)
    expect(onDiskPosters.filter((file) => !files.includes(file))).toEqual([])
  })
})
