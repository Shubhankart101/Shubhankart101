import { describe, expect, it } from 'vitest'
import { getPhoneLcdContent } from './phoneLcd.js'
import { getSceneLayerWeight } from './sound.js'

describe('desk phone caller-ID display', () => {
  it('shows an incoming call while ringing, even during an outage', () => {
    expect(getPhoneLcdContent(null, '10:05', true)).toMatchObject({ mode: 'ringing', title: 'INCOMING CALL' })
    expect(getPhoneLcdContent({ active: true, scenarioId: 'x' }, '10:05', true).mode).toBe('ringing')
  })

  it('falls back to the pager alert or idle line', () => {
    expect(getPhoneLcdContent({ active: true, scenarioId: 'cert-expiry' }, '10:05').title).toBe('SEV-1: CERT-EXPIRY')
    expect(getPhoneLcdContent(null, '10:05').title).toBe('LINE 1: READY')
  })
})

describe('outdoor ambience beds', () => {
  it('matches each recorded bed to its time of day and weather', () => {
    expect(getSceneLayerWeight('birds', 'morning', 'clear')).toBeGreaterThan(0)
    expect(getSceneLayerWeight('birds', 'night', 'clear')).toBe(0)
    expect(getSceneLayerWeight('crickets', 'night', 'clear')).toBeGreaterThan(0)
    expect(getSceneLayerWeight('crickets', 'night', 'storm')).toBe(0)
    expect(getSceneLayerWeight('thunder', 'night', 'storm')).toBeGreaterThan(0)
    expect(getSceneLayerWeight('thunder', 'night', 'rain')).toBe(0)
    expect(getSceneLayerWeight('wind', 'day', 'snow')).toBeGreaterThan(0)
    expect(getSceneLayerWeight('traffic', 'day', 'clear')).toBeGreaterThan(getSceneLayerWeight('traffic', 'night', 'clear'))
  })
})
