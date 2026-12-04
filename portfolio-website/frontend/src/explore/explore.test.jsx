import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import XpLogin from '../XpLogin.jsx'
import { getGithubRepos } from '../api.js'
import { GitHubApp } from './apps.jsx'
import { focusReducer } from './focus.js'
import { createSnake, stepSnake, turnSnake } from './games.js'
import { runShell } from './shell.js'
import System7 from './System7.jsx'
import RolodexCard from './RolodexCard.jsx'

const projects = [
  { title: 'DevTrack', slug: 'DevTrack', summary: 'Issue tracking with automated delivery.', description: 'A delivery-focused API.', category: 'API', stack: ['Python', 'Django'], repo_url: 'https://github.com/Shubhankart101/DevTrack' },
]
const profile = { email: 'me@example.com', linkedin: 'https://linkedin.com/in/me', github: 'https://github.com/me' }

const tracks = vi.hoisted(() => ({ end: {} }))
vi.mock('./sound.js', async (importOriginal) => ({
  ...(await importOriginal()),
  playKalinka: (onEnd) => { tracks.end.kalinka = onEnd; return () => {} },
  playAnthem: (onEnd) => { tracks.end.anthem = onEnd; return () => {} },
}))

vi.mock('../api.js', () => ({
  hasConfiguredApi: false,
  createContact: vi.fn(),
  getSpotifyData: vi.fn(() => new Promise(() => {})),
  getGithubRepos: vi.fn(),
}))

describe('Soviet Windows log-on screen', () => {
  it('plays the anthem over the log-off screen, then returns to the Guest log-on', async () => {
    render(<XpLogin onLogin={vi.fn()} loggingOff />)
    expect(screen.getByRole('status', { name: 'Logging off' })).toHaveTextContent('до свидания')
    expect(screen.queryByRole('button', { name: /guest/i })).not.toBeInTheDocument()
    act(() => tracks.end.anthem())
    expect(await screen.findByRole('button', { name: /guest/i })).toBeInTheDocument()
  })

  it('waits for Kalinka to finish before the log-on screen, and for the anthem before the desk', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onLogin = vi.fn()
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<XpLogin onLogin={onLogin} />)

    await user.click(screen.getByRole('button', { name: /power on/i }))
    expect(screen.getByRole('status', { name: 'Starting up' })).toHaveTextContent('Soviet Windows')
    await vi.advanceTimersByTimeAsync(60000)
    expect(screen.queryByRole('button', { name: /guest/i })).not.toBeInTheDocument()
    act(() => tracks.end.kalinka())
    await user.click(await screen.findByRole('button', { name: /guest/i }))
    expect(await screen.findByText('добро пожаловать')).toBeInTheDocument()
    await vi.advanceTimersByTimeAsync(60000)
    expect(onLogin).not.toHaveBeenCalled()
    act(() => tracks.end.anthem())
    await vi.advanceTimersByTimeAsync(800)
    await vi.waitFor(() => expect(onLogin).toHaveBeenCalledOnce())
    vi.useRealTimers()
  })
})

describe('GitHub app', () => {
  it('lists only the featured repositories from the README', async () => {
    const repo = (name, language) => ({ name, url: `https://github.com/Shubhankart101/${name}`, description: '', language, stars: 0, forks: 0, watchers: 0, openIssues: 0, updatedAt: '2026-10-10T12:00:00Z', isFork: false, isArchived: false })
    getGithubRepos.mockResolvedValue([repo('DevTrack', 'Python'), repo('spring-petclinic', 'CSS'), repo('TerraformRepoForNotes', 'HCL')])
    render(<GitHubApp />)

    expect(await screen.findByRole('link', { name: 'DevTrack' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'spring-petclinic' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'TerraformRepoForNotes' })).not.toBeInTheDocument()
  })
})

describe('explore mode logic', () => {
  it('walks the focus stack one level at a time', () => {
    let stack = focusReducer(['desk'], { type: 'focus', id: 'crt' })
    expect(stack).toEqual(['desk', 'games', 'crt'])
    stack = focusReducer(stack, { type: 'back' })
    expect(stack).toEqual(['desk', 'games'])
    expect(focusReducer(['desk'], { type: 'back' })).toEqual(['desk'])
  })

  it('grows the snake on food and ends the game on a wall', () => {
    let state = createSnake(() => 0)
    state = { ...state, food: { x: 7, y: 7 } }
    state = stepSnake(state, () => 0)
    expect(state.snake).toHaveLength(4)
    expect(state.score).toBe(10)
    expect(turnSnake(state, { x: -1, y: 0 }).nextDir).toEqual({ x: 1, y: 0 })
    for (let step = 0; step < 20 && !state.over; step += 1) state = stepSnake(state, () => 0)
    expect(state.over).toBe(true)
  })

  it('runs MacTerminal commands against the virtual file system', () => {
    expect(runShell('ls', { projects }).lines[0]).toContain('Career/')
    const moved = runShell('cd Projects', { projects })
    expect(moved.cwd).toBe('/Users/shubhankar/Projects')
    expect(runShell('open DevTrack.disk', { cwd: moved.cwd, projects }).action).toEqual({ type: 'openProject', slug: 'DevTrack' })
    expect(runShell('rm -rf /', { projects }).lines).toEqual(['rm: refused.'])
    expect(runShell('sudo rm -rf /', { projects }).lines).toContain('Just kidding. Everything is still here.')
  })
})

describe('System 7 desktop', () => {
  it('opens windows from desktop icons and loads disks into the browser', async () => {
    const user = userEvent.setup()
    const onOpenProject = vi.fn()
    const { rerender } = render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" onOpenProject={onOpenProject} />)

    const career = screen.getByRole('button', { name: 'Career' })
    await user.click(career)
    await user.click(career)
    expect(screen.getByRole('region', { name: 'Career' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close Career' }))
    expect(screen.queryByRole('region', { name: 'Career' })).not.toBeInTheDocument()

    await user.dblClick(screen.getByRole('button', { name: 'Projects' }))
    await user.dblClick(screen.getByRole('button', { name: 'DevTrack' }))
    expect(onOpenProject).toHaveBeenCalledWith('DevTrack')

    rerender(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" browserSlug="DevTrack" onOpenProject={onOpenProject} />)
    expect(screen.getByRole('region', { name: 'Project: DevTrack' })).toHaveTextContent('Issue tracking with automated delivery.')
    expect(screen.getByRole('link', { name: /open repository/i })).toHaveAttribute('href', projects[0].repo_url)
  })

  it('opens apps requested by desk props and searches every project', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" />)

    rerender(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" request={{ id: 'approach', n: 1 }} />)
    const approach = screen.getByRole('region', { name: 'Approach' })
    expect(approach).toHaveTextContent('Start with the outcome.')
    await user.click(screen.getByRole('button', { name: 'Next →' }))
    expect(approach).toHaveTextContent('Make the change legible.')

    await user.dblClick(screen.getByRole('button', { name: 'Projects' }))
    await user.type(screen.getByRole('searchbox', { name: 'Find projects' }), 'nothing-matches')
    expect(screen.getByText('No disks match.')).toBeInTheDocument()
  })

  it('flips Rolodex cards with the tabs', async () => {
    const user = userEvent.setup()
    render(<RolodexCard profile={profile} resumeUrl="/RESUME.pdf" />)
    expect(screen.getByRole('tabpanel')).toHaveTextContent('me@example.com')
    await user.click(screen.getByRole('tab', { name: 'Resume' }))
    expect(screen.getByRole('link', { name: /download/i })).toHaveAttribute('href', '/RESUME.pdf')
  })
})
