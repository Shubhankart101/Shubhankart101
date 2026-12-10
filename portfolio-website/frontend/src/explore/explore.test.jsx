import { describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import XpLogin from '../XpLogin.jsx'
import { getGithubRepos } from '../api.js'
import { GitHubApp } from './apps.jsx'
import { ShortcutsDialog, TouchHud } from './DeskStage.jsx'
import { computeCameraFraming, focusReducer, htmlScreenEventHandlers, isMacScreenVisible, isPropInteractive, LAMP_HITBOX, PROP_HIT_SCALE, shouldShowHands, SPOTS } from './focus.js'
import { buildFileSystem, completeShellInput, runShell } from './shell.js'
import { CARTS, createOps, createSnake, stepOps, stepSnake, turnSnake } from './games.js'
import { getIncidentActionOutput, INCIDENT_SCENARIOS } from './incidents.js'
import { INCIDENT_LESSONS } from './incidentLessons.js'
import { buildArchitectureGraph } from '../data/concierge.js'
import { DESK_SECRETS, getEnvironmentProfile, getIstClockParts, getSkyPalette, GOLDEN_DISK_PROJECT, hasAllSecrets, mapWmoCodeToWeather, resolveWeather, SOVIET_TELEMETRY_NODES as TELEMETRY_NODES, unlockSecret } from './secrets.js'
import { sound } from './sound.js'
import System7 from './System7.jsx'
import RolodexCard from './RolodexCard.jsx'

const projects = [
  { title: 'DevTrack', slug: 'DevTrack', summary: 'Issue tracking with automated delivery.', description: 'A delivery-focused API.', category: 'API', stack: ['Python', 'Django'], repo_url: 'https://github.com/Shubhankart101/DevTrack' },
]
const profile = { email: 'me@example.com', linkedin: 'https://linkedin.com/in/me', github: 'https://github.com/me' }

const tracks = vi.hoisted(() => ({ end: {} }))
vi.mock('./sound.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    nextBootTrack: () => actual.BOOT_PLAYLIST[0],
    playPlaylistTrack: (item, onEnd) => { tracks.plays = (tracks.plays || 0) + 1; tracks.end[item.title.split('.')[0].toLowerCase()] = onEnd; return () => {} },
  }
})

vi.mock('../api.js', () => ({
  hasConfiguredApi: false,
  hasContactEndpoint: false,
  addGuestbookEntry: vi.fn(async ({ author, badge, note }) => [{ id: 'gb-test', author, badge, note }]),
  createContact: vi.fn(),
  getGuestbook: vi.fn(async () => [{ id: 'gb-seed', author: 'Ops Bot', badge: 'SYSTEM 7', note: 'Ready on deck.' }]),
  getPlatformStatus: vi.fn(async () => ({ status: 'ONLINE', sha: 'main', updatedAt: '' })),
  getWorkflowHealth: vi.fn(async () => []),
  getContributions: vi.fn(async () => null),
  getSpotifyData: vi.fn(() => new Promise(() => {})),
  getGithubRepos: vi.fn(),
  loadStaticGithubRepos: vi.fn(async () => { throw new Error('no static snap') }),
}))

describe('Keyboard shortcuts dialog', () => {
  it('lists shortcuts and closes on Escape without reaching other key handlers', () => {
    const onClose = vi.fn()
    const outer = vi.fn()
    window.addEventListener('keydown', outer)
    render(<ShortcutsDialog onClose={onClose} />)
    expect(screen.getByRole('dialog', { name: /keyboard shortcuts/i })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
    window.removeEventListener('keydown', outer)
  })
})

describe('Soviet Windows log-on screen', () => {
  it('plays only the State Anthem over the log-off screen, then returns to the Guest log-on', async () => {
    tracks.end = {}
    render(<XpLogin onLogin={vi.fn()} loggingOff />)
    expect(screen.getByRole('status', { name: 'Logging off' })).toHaveTextContent('до свидания')
    expect(screen.queryByRole('button', { name: /guest/i })).not.toBeInTheDocument()
    expect(Object.keys(tracks.end)).toEqual(['anthem'])
    act(() => tracks.end.anthem())
    expect(await screen.findByRole('button', { name: /guest/i })).toBeInTheDocument()
  })

  describe('Macintosh screen visibility', () => {
    it('only shows the interactive System 7 layer when the Mac is focused', () => {
      expect(isMacScreenVisible('site', 'desk')).toBe(false)
      expect(isMacScreenVisible('explore', 'desk')).toBe(false)
      expect(isMacScreenVisible('explore', 'mac')).toBe(true)
    })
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

  it('offers an accessible skip button during the boot screen for mobile and desktop users', async () => {
    const user = userEvent.setup()
    render(<XpLogin onLogin={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /power on/i }))
    await user.click(screen.getByRole('button', { name: /skip/i }))
    expect(await screen.findByRole('button', { name: /guest/i })).toBeInTheDocument()
  })

  it('switches to legacy view from both the power screen and Guest log-on screen', async () => {
    const user = userEvent.setup()
    const onClassic = vi.fn()
    render(<XpLogin onLogin={vi.fn()} onClassic={onClassic} />)
    await user.click(screen.getByRole('link', { name: /legacy view/i }))
    expect(onClassic).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /power on/i }))
    await user.click(screen.getByRole('button', { name: /skip/i }))
    await user.click(screen.getByRole('link', { name: /open legacy view/i }))
    expect(onClassic).toHaveBeenCalledTimes(2)
  })

  it('re-enters the Kalinka boot window when powered back on after Turn off computer', async () => {
    const user = userEvent.setup()
    render(<XpLogin onLogin={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /power on/i }))
    act(() => tracks.end.kalinka())
    expect(await screen.findByRole('button', { name: /guest/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /turn off computer/i }))
    const turnBackOn = await screen.findByRole('button', { name: /safe to turn off your computer/i })
    await user.click(turnBackOn)

    expect(screen.getByRole('status', { name: 'Starting up' })).toHaveTextContent('KALINKA.WAV')
    act(() => tracks.end.kalinka())
    expect(await screen.findByRole('button', { name: /guest/i })).toBeInTheDocument()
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

  it('keeps portrait mobile camera inside the room while preserving desktop framing', () => {
    expect(computeCameraFraming('desk', 1280 / 800)).toEqual({ fov: 40, pullBack: 1 })
    const portrait = computeCameraFraming('desk', 390 / 844)
    expect(portrait.fov).toBeGreaterThan(50)
    const camY = SPOTS.desk.target[1] + (SPOTS.desk.position[1] - SPOTS.desk.target[1]) * portrait.pullBack
    const camZ = SPOTS.desk.target[2] + (SPOTS.desk.position[2] - SPOTS.desk.target[2]) * portrait.pullBack
    expect(camY).toBeLessThan(2.7)
    expect(camZ).toBeLessThan(5)
    expect(computeCameraFraming('mac', 390 / 844).pullBack).toBeLessThanOrEqual(1.75)
  })

  it('provides touch HUD controls for CRT games, floppy disks, radio, and Mac shortcuts', async () => {
    const user = userEvent.setup()
    const crtControlRef = { current: { pressStart: vi.fn(), turn: vi.fn(), setPaddle: vi.fn() } }
    const onInsertCart = vi.fn()
    const onFocusCrt = vi.fn()
    const onInsertDisk = vi.fn()
    const onOpenApp = vi.fn()
    const radio = { paused: true, track: { name: 'Adhoora.' }, tune: vi.fn(), togglePlay: vi.fn() }

    const { rerender } = render(
      <TouchHud top="crt" cart="snake" projects={projects} browserSlug={null} radio={radio} onInsertCart={onInsertCart} onFocusCrt={onFocusCrt} onInsertDisk={onInsertDisk} onOpenApp={onOpenApp} crtControlRef={crtControlRef} />,
    )
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Move up' }))
    expect(crtControlRef.current.turn).toHaveBeenCalledWith(0, -1)
    await user.click(screen.getByRole('button', { name: 'Start or pause game' }))
    expect(crtControlRef.current.pressStart).toHaveBeenCalledOnce()

    rerender(
      <TouchHud top="crt" cart="bricks" projects={projects} browserSlug={null} radio={radio} onInsertCart={onInsertCart} onFocusCrt={onFocusCrt} onInsertDisk={onInsertDisk} onOpenApp={onOpenApp} crtControlRef={crtControlRef} />,
    )
    const leftBtn = screen.getByRole('button', { name: 'Move left' })
    fireEvent.pointerDown(leftBtn)
    expect(crtControlRef.current.setPaddle).toHaveBeenLastCalledWith(true, false)
    fireEvent.pointerCancel(leftBtn)
    expect(crtControlRef.current.setPaddle).toHaveBeenLastCalledWith(false, false)

    rerender(
      <TouchHud top="rack" cart={null} projects={projects} browserSlug={null} radio={radio} onInsertCart={onInsertCart} onFocusCrt={onFocusCrt} onInsertDisk={onInsertDisk} onOpenApp={onOpenApp} crtControlRef={crtControlRef} />,
    )
    await user.click(screen.getByRole('button', { name: 'DevTrack' }))
    expect(onInsertDisk).toHaveBeenCalledWith('DevTrack')

    rerender(
      <TouchHud top="radio" cart={null} projects={projects} browserSlug={null} radio={radio} onInsertCart={onInsertCart} onFocusCrt={onFocusCrt} onInsertDisk={onInsertDisk} onOpenApp={onOpenApp} crtControlRef={crtControlRef} />,
    )
    await user.click(screen.getByRole('button', { name: 'Play radio' }))
    expect(radio.togglePlay).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: 'Next station' }))
    expect(radio.tune).toHaveBeenCalledWith(1)

    rerender(
      <TouchHud top="mac" cart={null} projects={projects} browserSlug={null} radio={radio} onInsertCart={onInsertCart} onFocusCrt={onFocusCrt} onInsertDisk={onInsertDisk} onOpenApp={onOpenApp} crtControlRef={crtControlRef} />,
    )
    await user.click(screen.getByRole('button', { name: 'Terminal' }))
    expect(onOpenApp).toHaveBeenCalledWith('terminal')
  })

  it('flips Rolodex cards with the tabs', async () => {
    const user = userEvent.setup()
    render(<RolodexCard profile={profile} resumeUrl="/RESUME.pdf" />)
    expect(screen.getByRole('tabpanel')).toHaveTextContent('me@example.com')
    await user.click(screen.getByRole('tab', { name: 'Resume' }))
    expect(screen.getByRole('link', { name: /download/i })).toHaveAttribute('href', '/RESUME.pdf')
  })

  it('exposes all projects in MacTerminal filesystem without truncating at 16', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({
      title: `Project${i + 1}`,
      slug: `Project${i + 1}`,
      summary: `Summary ${i + 1}`,
      stack: ['Terraform'],
    }))
    const fs = buildFileSystem(many)
    expect(Object.keys(fs.children.Users.children.shubhankar.children.Projects.children)).toHaveLength(20)
    const result = runShell('ls /Users/shubhankar/Projects', { projects: many })
    const entries = result.lines[0].split('  ')
    expect(entries).toContain('Project20.disk')
    expect(entries.filter((entry) => entry.endsWith('.disk'))).toHaveLength(20)
  })

  it('prevents Lamp hitbox overlap and disables Lamp clicks when focused on either monitor', () => {
    // Lamp is interactive on the desk overview, but disabled while zoomed into Mac, CRT, or Rolodex.
    expect(isPropInteractive('explore', 'desk', { child: false })).toBe(true)
    expect(isPropInteractive('explore', 'mac', { child: false })).toBe(false)
    expect(isPropInteractive('explore', 'crt', { child: false })).toBe(false)
    expect(isPropInteractive('explore', 'rolodex', { child: false })).toBe(false)
    expect(isPropInteractive('explore', 'crt', { child: true })).toBe(true)

    // Verify Lamp's expanded hitbox never enters the Macintosh or CRT horizontal spans.
    const halfWidth = (LAMP_HITBOX.hit[0] * PROP_HIT_SCALE) / 2
    const centerX = LAMP_HITBOX.position[0] + LAMP_HITBOX.hitAt[0]
    const lampMinX = centerX - halfWidth
    const lampMaxX = centerX + halfWidth
    const macMinX = -0.3
    const crtMaxX = -0.705
    expect(lampMaxX).toBeLessThan(macMinX)
    expect(lampMinX).toBeGreaterThan(crtMaxX)
  })

  it('isolates Html monitor pointer and click events from bubbling to R3F Canvas listeners', async () => {
    const user = userEvent.setup()
    const canvasHost = document.createElement('div')
    const portalHost = document.createElement('div')
    canvasHost.appendChild(portalHost)
    document.body.appendChild(canvasHost)

    const onCanvasClick = vi.fn()
    const onCanvasPointerDown = vi.fn()
    canvasHost.addEventListener('click', onCanvasClick)
    canvasHost.addEventListener('pointerdown', onCanvasPointerDown)

    const root = createRoot(portalHost)
    try {
      await act(async () => {
        root.render(
          <div {...htmlScreenEventHandlers}>
            <button type="button">Inside Mac</button>
          </div>,
        )
      })
      await user.click(screen.getByRole('button', { name: 'Inside Mac' }))
      expect(onCanvasPointerDown).not.toHaveBeenCalled()
      expect(onCanvasClick).not.toHaveBeenCalled()
    } finally {
      await act(async () => {
        root.unmount()
      })
      canvasHost.remove()
    }
  })

  it('closes System 7 menus when clicking windows and unrolls windows on zoom', async () => {
    const user = userEvent.setup()
    render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" />)

    await user.dblClick(screen.getByRole('button', { name: 'About Me' }))
    const win = screen.getByRole('region', { name: 'About Me' })
    expect(win).toHaveTextContent('DevOps')

    await user.click(screen.getByRole('button', { name: 'Apple menu' }))
    expect(screen.getByRole('button', { name: /about this macintosh/i })).toBeInTheDocument()

    // Clicking anywhere inside a window dismisses an open menu bar dropdown.
    fireEvent.pointerDown(win)
    expect(screen.queryByRole('button', { name: /about this macintosh/i })).not.toBeInTheDocument()

    // Rolling up hides the body; zooming unrolls and reveals the window body again.
    await user.dblClick(win.querySelector('.s7-titlebar'))
    expect(win).not.toHaveTextContent('DevOps')
    await user.click(screen.getByRole('button', { name: 'Zoom About Me' }))
    expect(win).toHaveTextContent('DevOps')
  })

  it('supports Tab autocompletion and DevOps CLI commands in MacTerminal shell', () => {
    expect(completeShellInput('open Proj', { projects }).next).toBe('open Projects/')
    expect(completeShellInput('cd Pro', { projects }).next).toBe('cd Projects/')
    expect(runShell('terraform plan', { projects }).lines.join(' ')).toContain('Plan: 0 to add')
    expect(runShell('kubectl get pods', { projects }).lines.join(' ')).toContain('portfolio-frontend')
    expect(runShell('tree', { projects }).lines.join(' ')).toContain('Credentials.txt')
    expect(runShell('man kubectl', { projects }).lines[0]).toContain('workload pods')
  })

  it('includes Deploy Ops third CRT cartridge game logic and touch controls', () => {
    expect(CARTS.map((cart) => cart.id)).toEqual(['snake', 'bricks', 'ops'])
    const state = createOps()
    state.drops.push({ x: state.paddle.x + 10, y: 215, w: 12, h: 12, vy: 80, kind: 'deploy', hit: false })
    stepOps(state, 0.05, { left: 0, right: 0 }, () => 0.9)
    expect(state.score).toBe(15)

    state.drops.push(
      { x: state.paddle.x + 10, y: 215, w: 14, h: 14, vy: 80, kind: 'outage', hit: false },
      { x: state.paddle.x + 10, y: 215, w: 14, h: 14, vy: 80, kind: 'outage', hit: false },
      { x: state.paddle.x + 10, y: 215, w: 14, h: 14, vy: 80, kind: 'outage', hit: false },
    )
    stepOps(state, 0.05, { left: 0, right: 0 }, () => 0.9)
    expect(state.over).toBe(true)

    const crtControlRef = { current: { pressStart: vi.fn(), turn: vi.fn(), setPaddle: vi.fn() } }
    render(
      <TouchHud top="crt" cart="ops" projects={projects} browserSlug={null} radio={{ paused: true, track: null, tune: vi.fn(), togglePlay: vi.fn() }} onInsertCart={vi.fn()} onFocusCrt={vi.fn()} onInsertDisk={vi.fn()} onOpenApp={vi.fn()} crtControlRef={crtControlRef} />,
    )
    expect(screen.getByRole('button', { name: 'Move left' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Move right' })).toBeInTheDocument()
  })

  it('displays Problem, Architecture, and Outcome case study highlights in System 7 project browser', () => {
    render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" browserSlug="DevTrack" onOpenProject={vi.fn()} />)
    const win = screen.getByRole('region', { name: 'Project: DevTrack' })
    expect(win).toHaveTextContent('Problem')
    expect(win).toHaveTextContent('Architecture')
    expect(win).toHaveTextContent('Outcome')
  })

  it('tracks all 5 desk secrets, computes time-of-day sky palettes, and toggles room ambience state', () => {
    window.localStorage?.clear()
    expect(getSkyPalette(new Date('2026-01-01T11:00:00')).period).toBe('day')
    expect(getSkyPalette(new Date('2026-01-01T17:30:00')).period).toBe('dusk')
    expect(getSkyPalette(new Date('2026-01-01T23:00:00')).period).toBe('night')

    let current = []
    DESK_SECRETS.forEach((item) => {
      current = unlockSecret(item.id)
    })
    expect(hasAllSecrets(current)).toBe(true)
    expect(GOLDEN_DISK_PROJECT.slug).toBe('MinistryOfDevOpsGold')

    const seen = []
    const unsub = sound.subscribeAmbience((val) => seen.push(val))
    sound.setAmbience(true)
    expect(sound.isAmbienceOn()).toBe(true)
    sound.setAmbience(false)
    expect(sound.isAmbienceOn()).toBe(false)
    expect(seen).toEqual([true, false])
    unsub()
  })

  it('supports ask, secrets, guestbook, and sudo rm -rf secret action in MacTerminal shell', () => {
    const askOut = runShell('ask "Django"', { projects })
    expect(askOut.lines.join(' ')).toContain('DevTrack')

    const secretOut = runShell('secrets', { projects, secrets: ['lamp', 'coffee'] })
    expect(secretOut.lines.join(' ')).toContain('Desk Secrets (2/5)')
    expect(secretOut.lines.join(' ')).toContain('[✓] Night Shift')

    const gbOut = runShell('guestbook', { projects })
    expect(gbOut.action).toEqual({ type: 'openWindow', id: 'guestbook' })

    const nukeOut = runShell('sudo rm -rf /', { projects })
    expect(nukeOut.action).toEqual({ type: 'secret', id: 'terminal' })
  })

  it('runs Calculator, Pixel Paint, Activity Monitor, Arch Map, Guestbook, View themes, and Screensaver in System 7', async () => {
    const user = userEvent.setup()
    render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" secrets={['lamp']} onOpenProject={vi.fn()} />)

    // Calculator via File menu: 7 * 6 = 42
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: 'Calculator' }))
    const calcWin = screen.getByRole('region', { name: 'Calculator' })
    await screen.findByTestId('s7-calc-display')
    await user.click(calcWin.querySelector('button:nth-child(5)')) // '7'
    await user.click(calcWin.querySelector('button:nth-child(4)')) // '*'
    await user.click(calcWin.querySelector('button:nth-child(11)')) // '6'
    await user.click(calcWin.querySelector('button:nth-child(16)')) // '='
    expect(screen.getByTestId('s7-calc-display')).toHaveTextContent('42')

    // Activity Monitor via Help menu shows secrets count
    await user.click(screen.getByRole('button', { name: 'Help' }))
    await user.click(screen.getByRole('button', { name: /desk secrets/i }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Activity Monitor' })).toHaveTextContent('Desk Secrets Discovered: 1 / 5'))

    // Pixel Paint opens from File menu
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: 'Pixel Paint' }))
    const paintWin = screen.getByRole('region', { name: 'Pixel Paint' })
    await waitFor(() => expect(paintWin).toHaveTextContent('Export PNG'))

    // Guestbook desktop window signs a new note
    await user.dblClick(screen.getByRole('button', { name: 'Guestbook' }))
    const gbWin = screen.getByRole('region', { name: 'Desk Guestbook' })
    await waitFor(() => expect(gbWin).toHaveTextContent('Ops Bot'))
    await user.type(gbWin.querySelector('input[aria-label="Guestbook name"]'), 'Maya')
    await user.type(gbWin.querySelector('input[aria-label="Guestbook note"]'), 'Awesome OS simulator!')
    await user.click(gbWin.querySelector('button[type="submit"]'))
    expect(await screen.findByText('Awesome OS simulator!')).toBeInTheDocument()

    // View menu switches CRT theme & invokes screensaver (dismissible by click)
    await user.click(screen.getByRole('button', { name: 'View' }))
    await user.click(screen.getByRole('button', { name: 'Theme: Green UNIX' }))
    expect(document.querySelector('.s7')).toHaveClass('s7-theme-green')

    await user.click(screen.getByRole('button', { name: 'View' }))
    const playsBefore = tracks.plays || 0
    await user.click(screen.getByRole('button', { name: 'Soviet CRT Screensaver' }))
    const saverBtn = await screen.findByRole('button', { name: /soviet crt starfield screensaver/i })
    expect(saverBtn).toBeInTheDocument()
    await user.click(saverBtn)
    expect(screen.queryByRole('button', { name: /soviet crt starfield screensaver/i })).not.toBeInTheDocument()

    // The Screen Saver control panel picks the saver (with a silent preview) and tests it full-screen.
    await user.click(screen.getByRole('button', { name: 'View' }))
    await user.click(screen.getByRole('button', { name: 'Choose Screen Saver…' }))
    const panel = screen.getByRole('region', { name: 'Screen Saver' })
    await user.click(within(panel).getByRole('radio', { name: 'Air Defence Radar' }))
    expect(window.localStorage.getItem('desk-screensaver')).toBe('radar')
    expect(await within(panel).findByRole('button', { name: /air defence radar screensaver/i })).toBeInTheDocument()
    await user.selectOptions(within(panel).getByRole('combobox'), '300000')
    expect(window.localStorage.getItem('desk-screensaver-delay')).toBe('300000')
    await user.click(within(panel).getByRole('button', { name: /test/i }))
    const radar = await screen.findAllByRole('button', { name: /air defence radar screensaver/i })
    expect(radar.length).toBe(2)
    // Screensavers are silent: no song starts while they run.
    expect(tracks.plays || 0).toBe(playsBefore)
    window.localStorage.removeItem('desk-screensaver')
    window.localStorage.removeItem('desk-screensaver-delay')
  })

  it('runs 3AM outage drill commands in MacTerminal and renders Platform Telemetry & TraceStepper in System 7', async () => {
    const user = userEvent.setup()

    // Shell 3AM drill flow: trigger -> inspect logs -> resolve.
    const drillStart = runShell('drill', { projects })
    expect(drillStart.action).toEqual({ type: 'startIncident', id: 'aks-oom' })
    const logs = runShell('kubectl describe pod', { projects, incident: { active: true, scenarioId: 'aks-oom' } })
    expect(logs.lines.join(' ')).toContain('Exit Code: 137')
    const resolved = runShell('resolve', { projects, incident: { active: true, scenarioId: 'aks-oom' } })
    expect(resolved.action).toEqual({ type: 'resolveIncident' })

    const onTriggerIncident = vi.fn()
    render(
      <System7
        projects={projects}
        profile={profile}
        resumeUrl="/RESUME.pdf"
        browserSlug="DevTrack"
        onTriggerIncident={onTriggerIncident}
        onOpenProject={vi.fn()}
      />,
    )

    // System 7 browser window shows TraceStepper controls and advances node steps.
    const browserWin = screen.getByRole('region', { name: 'Project: DevTrack' })
    expect(browserWin).toHaveTextContent('ingress.validate')
    await user.click(browserWin.querySelector('.s7-trace button:nth-child(3)')) // Next step
    expect(browserWin).toHaveTextContent('domain.execute')

    // Platform Telemetry window opens via File menu.
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: 'Platform Telemetry' }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Platform Telemetry' })).toHaveTextContent('azurerm_static_web_app'))

    // 3AM Outage Drill triggers incident handler & opens MacTerminal.
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: '3AM Outage Drill' }))
    expect(onTriggerIncident).toHaveBeenCalledOnce()
    expect(screen.getByRole('region', { name: 'MacTerminal' })).toBeInTheDocument()
  })

  it('teaches every livesite incident: concept, runbook, post-mortem and prevention', () => {
    INCIDENT_SCENARIOS.forEach((sc) => {
      const lesson = INCIDENT_LESSONS[sc.id]
      expect(lesson, sc.id).toBeTruthy()
      expect(lesson.steps.length).toBeGreaterThanOrEqual(3)
      lesson.steps.forEach((step) => expect(step.why.length).toBeGreaterThan(10))
      expect(lesson.fix.length).toBeGreaterThanOrEqual(2)
      expect(lesson.prevention.length).toBeGreaterThanOrEqual(3)
      expect(lesson.signals.length).toBeGreaterThanOrEqual(3)

      expect(getIncidentActionOutput('explain', sc.id).lines.join('\n')).toContain('WHY IT HAPPENED')
      expect(getIncidentActionOutput('runbook', sc.id).lines.join('\n')).toContain('INVESTIGATE')
      const resolved = getIncidentActionOutput('resolve', sc.id)
      expect(resolved.resolved).toBe(true)
      expect(resolved.lines.join('\n')).toMatch(/ROOT CAUSE[\s\S]*HOW TO PREVENT IT[\s\S]*KEY TAKEAWAY/)
      expect(getIncidentActionOutput('explain', sc.id).resolved).toBe(false)
    })
    expect(Object.keys(INCIDENT_LESSONS).sort()).toEqual(INCIDENT_SCENARIOS.map((sc) => sc.id).sort())

    const learn = runShell('explain', { projects, incident: { active: true, scenarioId: 'db-deadlock' } })
    expect(learn.lines.join('\n')).toContain('EXPLAIN: PG Pool Storm')
    expect(learn.action).toBeUndefined()
  })

  it('simulates all 10 Mainframe livesite incidents, real-time weather mapping, and README architecture parity', async () => {
    const user = userEvent.setup()

    // All 10 scenarios have diagnostics, drain/failover, and resolution steps.
    expect(INCIDENT_SCENARIOS).toHaveLength(10)
    INCIDENT_SCENARIOS.forEach((sc) => {
      expect(getIncidentActionOutput('inspect', sc.id).lines.length).toBeGreaterThan(0)
      expect(getIncidentActionOutput('drain', sc.id).lines.length).toBeGreaterThan(0)
      expect(getIncidentActionOutput('resolve', sc.id).resolved).toBe(true)
    })

    // Real-time WMO weather codes map accurately & Auto mode resolves to detected live weather.
    expect(mapWmoCodeToWeather(0)).toBe('clear')
    expect(mapWmoCodeToWeather(61)).toBe('rain')
    expect(mapWmoCodeToWeather(95)).toBe('storm')
    expect(mapWmoCodeToWeather(73)).toBe('snow')
    expect(resolveWeather('auto', 'storm')).toBe('storm')
    expect(resolveWeather('snow', 'rain')).toBe('snow')

    // Architecture graph mirrors README's 5 ecosystem pillars (10 + 7 + 8 + 11 + 3 = 39 repos).
    const archGraph = buildArchitectureGraph(projects)
    expect(archGraph.map((node) => node.repos.length)).toEqual([10, 7, 8, 11, 3])
    expect(archGraph[0].label).toBe('Cloud, DevOps & MSFDE Labs')

    // Mainframe & Calendar focus spots work cleanly.
    expect(focusReducer(['desk'], { type: 'focus', id: 'mainframe' })).toEqual(['desk', 'mainframe'])
    expect(focusReducer(['desk'], { type: 'focus', id: 'calendar' })).toEqual(['desk', 'calendar'])
    expect(focusReducer(['desk'], { type: 'focus', id: 'wallclock' })).toEqual(['desk', 'wallclock'])
    expect(isPropInteractive('explore', 'wallclock', { child: false })).toBe(false)
    expect(isPropInteractive('explore', 'calendar', { child: false })).toBe(false)
    expect(SPOTS.wallclock.target[1]).toBeGreaterThan(1.0)
    expect(SPOTS.wallclock.position[1]).toBeGreaterThan(1.0)
    // Night/Dusk/Morning/Day shifts expose >=2 mixed-gender coworkers and keep sun/moon inside window bay.
    for (const shift of ['morning', 'day', 'dusk', 'night']) {
      const envProf = getEnvironmentProfile(shift, 'clear')
      expect(envProf.crowd.occupancy).toBeGreaterThanOrEqual(2)
      expect(envProf.sky.celestPos[1]).toBeLessThanOrEqual(2.05)
    }

    // Interactive 80s/90s office audio mixer presets & layers update cleanly.
    sound.unlock()
    sound.setAmbienceMode('office')
    expect(sound.getAmbienceMode()).toBe('office')
    expect(['idle', 'running', 'suspended', 'off', 'muted']).toContain(sound.getAudioState())
    sound.setAmbienceLayer('keyboards', false)
    expect(sound.getAmbienceLayers().keyboards).toBe(false)
    sound.setAmbienceVolume(0.45)
    expect(sound.getAmbienceVolume()).toBe(0.45)
    sound.triggerOfficeCue('typing')
    sound.triggerOfficeCue('printer')
    sound.triggerOfficeCue('bell')
    sound.setAmbienceMode('off')
    expect(sound.isAmbienceOn()).toBe(false)

    // MacTerminal commands for mainframe and screensaver return actions.
    expect(runShell('mainframe', { projects }).action).toEqual({ type: 'openWindow', id: 'mainframe' })
    expect(runShell('screensaver', { projects }).action).toEqual({ type: 'screensaver' })

    const onTriggerIncident = vi.fn()
    const onResolveIncident = vi.fn()
    render(
      <System7
        projects={projects}
        profile={profile}
        resumeUrl="/RESUME.pdf"
        onTriggerIncident={onTriggerIncident}
        onResolveIncident={onResolveIncident}
        onOpenProject={vi.fn()}
      />,
    )

    // Mainframe ES-1840 Simulator Console opens and runs a multi-step outage triage.
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: 'Mainframe ES-1840' }))
    const mfWin = screen.getByRole('region', { name: 'Mainframe ES-1840' })
    await screen.findByRole('button', { name: 'Inject Outage' })
    await user.click(mfWin.querySelector('button[aria-pressed] + button + button')) // 3rd scenario: TLS Cert Expired
    await user.click(screen.getByRole('button', { name: 'Inject Outage' }))
    expect(onTriggerIncident).toHaveBeenCalledWith('cert-expiry')
    await user.click(screen.getByRole('button', { name: 'Inspect Logs' }))
    expect(mfWin).toHaveTextContent('ACME TXT record timeout')
    await user.click(screen.getByRole('button', { name: 'Resolve / Rollback' }))
    expect(onResolveIncident).toHaveBeenCalledOnce()

    // Office Audio Mixer opens and switches modes interactively.
    await user.click(screen.getByRole('button', { name: 'File' }))
    await user.click(screen.getByRole('button', { name: 'Office Audio Mixer' }))
    const audWin = screen.getByRole('region', { name: 'Office Audio Mixer' })
    await screen.findByRole('button', { name: '80s Office Loop' })
    expect(audWin).toHaveTextContent(/Office Audio Engine:/i)
    await user.click(screen.getByRole('button', { name: '80s Office Loop' }))
    expect(sound.getAmbienceMode()).toBe('office')
    await user.click(screen.getByRole('button', { name: 'Test Desk Phone' }))
    await user.click(screen.getByRole('button', { name: 'Audio Off' }))
    expect(sound.getAmbienceMode()).toBe('off')
    expect(audWin).toHaveTextContent('Interactive Cubicle Layers')
  })

  it('tracks IST Asia/Kolkata midnight calendar rollover and expands Soviet telemetry capitals to 12 nodes', async () => {
    const beforeIstMidnight = getIstClockParts(new Date('2026-12-07T18:29:59Z'))
    const afterIstMidnight = getIstClockParts(new Date('2026-12-07T18:30:00Z'))
    expect(beforeIstMidnight.dayKey).toBe('2026-12-07')
    expect(beforeIstMidnight.timeLabel).toBe('23:59:59')
    expect(afterIstMidnight.dayKey).toBe('2026-12-08')
    expect(afterIstMidnight.timeLabel).toBe('00:00:00')
    expect(afterIstMidnight.daysInMonth).toBe(31)

    // Cold War / Soviet CRT screensaver includes 12 capitals (MSK, BER, WAW, PRG, BON, PAR, LON, WDC, HAV, DEL, PEK, TYO).
    expect(TELEMETRY_NODES).toHaveLength(12)
    expect(TELEMETRY_NODES.map((n) => n.code)).toEqual(
      expect.arrayContaining(['MSK', 'BER', 'WAW', 'PRG', 'BON', 'PAR', 'LON', 'WDC', 'HAV', 'DEL', 'PEK', 'TYO']),
    )

    // GitHubApp keeps Featured default & expands to All Public on click.
    const user = userEvent.setup()
    const repo = (name, language) => ({
      name, url: `https://github.com/Shubhankart101/${name}`, description: '', language,
      stars: 2, forks: 1, watchers: 1, openIssues: 0, updatedAt: '2026-10-10T12:00:00Z', isFork: false, isArchived: false,
    })
    getGithubRepos.mockResolvedValue([repo('DevTrack', 'Python'), repo('spring-petclinic', 'CSS')])
    render(<GitHubApp />)
    expect(await screen.findByRole('link', { name: 'DevTrack' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'spring-petclinic' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /All \(2\)/i }))
    expect(screen.getByRole('link', { name: 'spring-petclinic' })).toBeInTheDocument()
  })

  it('displays canonical resume experience, education, internship, and hobbies in System 7 without trainer drift', async () => {
    const user = userEvent.setup()
    render(<System7 projects={projects} profile={profile} resumeUrl="/RESUME.pdf" onOpenProject={vi.fn()} />)

    await user.dblClick(screen.getByRole('button', { name: 'About Me' }))
    const aboutWin = screen.getByRole('region', { name: 'About Me' })
    expect(aboutWin).toHaveTextContent(/Languages: English, Hindi/i)
    expect(aboutWin).toHaveTextContent(/Reading Technical Books, Horology, Motorcycle Restoration/i)
    expect(aboutWin).not.toHaveTextContent(/Microsoft Certified Trainer/i)

    await user.dblClick(screen.getByRole('button', { name: 'Career' }))
    await user.dblClick(screen.getByRole('button', { name: /2017 IGNOU/i }))
    const eduDetail = screen.getByRole('region', { name: /2017 · IGNOU/i })
    expect(eduDetail).toHaveTextContent(/GSM and Communication Internship/i)
    expect(eduDetail).toHaveTextContent(/UPES Dehradun/i)
  })
})

describe('first-person desk hands', () => {
  it('rest on the keyboard and mouse whenever you are at the 3D desk', () => {
    expect(shouldShowHands('explore')).toBe(true)
    expect(shouldShowHands('classic')).toBe(false)
    expect(shouldShowHands(undefined)).toBe(false)
  })
})
