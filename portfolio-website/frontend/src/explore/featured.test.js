import { describe, expect, it } from 'vitest'
import projects from '../../public/projects.json'
import { FEATURED_REPOS } from './featured.js'

describe('featured project catalogue', () => {
  it('gives every featured repository README highlights for both views', () => {
    for (const name of FEATURED_REPOS) {
      const project = projects.find((item) => item.slug === name)
      expect(project, `${name} is missing from projects.json`).toBeDefined()
      expect(project.highlights?.length, `${name} has too few highlights`).toBeGreaterThanOrEqual(3)
      for (const line of project.highlights) expect(line.trim().length, `${name} has a blank highlight`).toBeGreaterThan(20)
    }
  })
})
