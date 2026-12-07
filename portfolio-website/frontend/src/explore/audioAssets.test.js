import { readdirSync, readFileSync, existsSync } from 'node:fs'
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
    onDisk.filter((name) => name.startsWith('ambience-')).forEach((name) => expect(credits).toContain(name))
  })
})
