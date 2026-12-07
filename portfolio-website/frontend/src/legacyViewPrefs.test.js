import { beforeEach, describe, expect, it } from 'vitest'
import { FEATURED_PROJECT_LIMIT, getVisibleProjects, readCleanMode, writeCleanMode } from './legacyViewPrefs.js'

beforeEach(() => window.localStorage.clear())

describe('legacy view preferences', () => {
  it('persists clean mode and defaults to off', () => {
    expect(readCleanMode()).toBe(false)
    writeCleanMode(true)
    expect(readCleanMode()).toBe(true)
    writeCleanMode(false)
    expect(readCleanMode()).toBe(false)
  })

  it('shows nine projects until the full list is requested', () => {
    const projects = Array.from({ length: FEATURED_PROJECT_LIMIT + 2 }, (_, index) => index)
    expect(getVisibleProjects(projects, false)).toEqual(projects.slice(0, 9))
    expect(getVisibleProjects(projects, true)).toEqual(projects)
  })
})
