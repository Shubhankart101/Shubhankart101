import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import InteractiveResume, { buildAtsPlainText } from './InteractiveResume.jsx'

const metrics = { years: 8, repos: 55, orig: 42, contribs: 460, certs: 17 }

describe('InteractiveResume ATS output', () => {
  it('uses the same standard headings as the PDF resume', () => {
    const text = buildAtsPlainText('all', metrics)
    const headings = [
      'PROFESSIONAL SUMMARY',
      'KEY ACHIEVEMENTS',
      'TECHNICAL SKILLS',
      'PROFESSIONAL EXPERIENCE',
      'PROJECTS',
      'CERTIFICATIONS (17 VERIFIED)',
      'EDUCATION & INTERNSHIP',
      'ADDITIONAL INFORMATION',
    ]
    const lines = text.split('\n')
    const positions = headings.map((heading) => lines.indexOf(heading))
    expect(positions.every((pos) => pos >= 0)).toBe(true)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
  })

  it('shows the plain-text ATS preview tab', () => {
    render(<InteractiveResume resumeUrl="/RESUME.pdf" />)
    fireEvent.click(screen.getByRole('tab', { name: 'ATS Preview' }))
    expect(screen.getByLabelText('ATS plain text preview').textContent).toContain('PROFESSIONAL EXPERIENCE')
  })
})
