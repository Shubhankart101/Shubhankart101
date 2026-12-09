import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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
    onDisk.filter((name) => name.startsWith('ambience-') || name.startsWith('song-')).forEach((name) => expect(credits).toContain(name))
  })

  it('keeps the ambient and cue loops small, since they download on every visit that turns sound on', () => {
    const MB = 1024 * 1024
    // Boot songs and the anthem stream on demand during boot/log-on, not with the ambient loops.
    const heavy = (name) => ['kalinka.mp3', 'anthem.mp3'].includes(name) || name.startsWith('song-')
    const loops = onDisk.filter((name) => !heavy(name))
    const total = loops.reduce((sum, name) => sum + statSync(join(audioDir, name)).size, 0)
    expect(total).toBeLessThan(6 * MB)
    loops.forEach((name) => expect(statSync(join(audioDir, name)).size, name).toBeLessThan(1.5 * MB))
  })
})
