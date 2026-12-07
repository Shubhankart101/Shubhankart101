import { describe, expect, it } from 'vitest'
import { arrivalFactor, blinkScale, gaitPose } from './locomotion.js'

describe('locomotion', () => {
  it('swings opposite legs and arms and only bends the swinging knee', () => {
    const pose = gaitPose(Math.PI / 4, 1)
    expect(pose.hipL).toBeLessThan(0)
    expect(pose.hipR).toBeGreaterThan(0)
    expect(Math.sign(pose.armL)).toBe(-Math.sign(pose.hipL))
    expect(pose.kneeL).toBeGreaterThan(pose.kneeR)
  })

  it('stands still when the walk blend is zero', () => {
    const pose = gaitPose(1.3, 0)
    expect(Object.values(pose).every((v) => v === 0)).toBe(true)
  })

  it('blinks briefly and otherwise keeps eyes open', () => {
    expect(blinkScale(0.075, 0)).toBeLessThan(0.2)
    expect(blinkScale(1.5, 0)).toBe(1)
  })

  it('slows walkers near a waypoint', () => {
    expect(arrivalFactor(5)).toBe(1)
    expect(arrivalFactor(0.1)).toBe(0.3)
  })
})
