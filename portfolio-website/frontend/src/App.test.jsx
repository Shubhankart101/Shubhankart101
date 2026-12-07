import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Portfolio from './Portfolio.jsx'
import RecoveryPage from './RecoveryPage.jsx'
import { sound } from './explore/sound.js'
import { addGuestbookEntry, createContact, getContributions, getGithubRepos, getGuestbook, getPlatformStatus, getProfile, getProject, getProjects, getSpotifyData, getWorkflowHealth } from './api.js'

vi.mock('./explore/DeskStage.jsx', () => ({
  default: ({ onOpenClassic }) => (
    <div data-testid="mock-desk-stage">
      <button type="button" onClick={onOpenClassic}>← Legacy view</button>
    </div>
  ),
}))

vi.mock('./api.js', () => ({
  apiBaseUrl: '/api',
  hasConfiguredApi: true,
  hasContactEndpoint: true,
  addGuestbookEntry: vi.fn(),
  createContact: vi.fn(),
  getContributions: vi.fn(),
  getGithubRepos: vi.fn(),
  loadStaticGithubRepos: vi.fn(async () => { throw new Error('no static snap') }),
  getGuestbook: vi.fn(),
  getPlatformStatus: vi.fn(),
  getProfile: vi.fn(),
  loadStaticProfile: vi.fn(async () => { throw new Error('no static profile') }),
  getProject: vi.fn(),
  getProjects: vi.fn(),
  getSpotifyData: vi.fn(),
  getWorkflowHealth: vi.fn(),
}))

const projects = [
  {
    title: 'CollabDocs', slug: 'CollabDocs', summary: 'A collaborative document workspace.',
    description: 'Shared documents and team workflows.', category: 'Product',
    stack: ['Python', 'Django'], repo_url: 'https://github.com/Shubhankart101/CollabDocs', demo_url: '',
  },
  {
    title: 'DevTrack', slug: 'DevTrack', summary: 'Issue tracking with automated delivery.',
    description: 'A delivery-focused issue tracking API.', category: 'API',
    stack: ['Python', 'Django', 'Terraform'], repo_url: 'https://github.com/Shubhankart101/DevTrack', demo_url: '',
  },
]

const githubRepositories = [
  { name: 'CloudKit', url: 'https://github.com/Shubhankart101/CloudKit', description: 'Cloud platform tooling', language: 'Python', stars: 5, forks: 2, watchers: 7, openIssues: 1, updatedAt: '2026-10-10T12:00:00Z', isFork: false, isArchived: false },
  { name: 'PipelineLab', url: 'https://github.com/Shubhankart101/PipelineLab', description: 'Build pipeline examples', language: 'Python', stars: 3, forks: 1, watchers: 4, openIssues: 2, updatedAt: '2026-10-12T12:00:00Z', isFork: true, isArchived: false },
  { name: 'SiteNotes', url: 'https://github.com/Shubhankart101/SiteNotes', description: 'Static documentation', language: 'HTML', stars: 2, forks: 0, watchers: 2, openIssues: 0, updatedAt: '2026-10-11T12:00:00Z', isFork: false, isArchived: true },
]

function filterProjects({ q = '', category = 'All' } = {}) {
  return projects.filter((project) => {
    const haystack = `${project.title} ${project.summary} ${project.stack.join(' ')}`.toLowerCase()
    return haystack.includes(q.toLowerCase()) && (category === 'All' || project.category === category)
  })
}

describe('portfolio website', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage?.clear()
    window.localStorage?.clear()
    getProfile.mockResolvedValue({
      name: 'Shubhankar Thapliyal', role: 'Azure DevOps Engineer | Technical Lead',
      location: 'New Delhi, India', email: 'shubhankar.thapliyal@gmail.com',
      linkedin: 'https://www.linkedin.com/in/shubhankarthapliyal',
      github: 'https://github.com/Shubhankart101', years_experience: 8,
      deployment_improvement: 35, incident_resolution_improvement: 25,
    })
    getGithubRepos.mockResolvedValue(githubRepositories)
    getSpotifyData.mockResolvedValue({
      configured: false,
      rangeLabel: 'LAST 4 WEEKS',
      nowPlaying: { isPlaying: false, track: null },
      lastPlayed: null,
      topTracks: [],
    })
    getProjects.mockImplementation(async (params) => filterProjects(params))
    getProject.mockImplementation(async (slug) => projects.find((project) => project.slug === slug))
    createContact.mockResolvedValue({ id: 1 })
    getGuestbook.mockResolvedValue([
      { id: 'seed-1', author: 'Desk Monitor', badge: 'SYSTEM 7', note: 'Production is steady.' },
    ])
    addGuestbookEntry.mockImplementation(async ({ author, badge, note }) => [
      { id: 'new-1', author, badge, note },
      { id: 'seed-1', author: 'Desk Monitor', badge: 'SYSTEM 7', note: 'Production is steady.' },
    ])
    getPlatformStatus.mockResolvedValue({ status: 'ONLINE', sha: 'abc1234', updatedAt: '' })
    getWorkflowHealth.mockResolvedValue([{ id: 'r1', name: 'Deploy Azure SWA', conclusion: 'success', headBranch: 'main' }])
    getContributions.mockResolvedValue({ totalContributions: 460, weeks: [[1, 2, 3, 4, 2, 1, 0]] })
  })

  it('keeps the README backup available from app error pages', () => {
    const { rerender } = render(<RecoveryPage code="404" />)

    expect(screen.getByRole('heading', { name: /route drifted off course/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open profile readme/i })).toHaveAttribute(
      'href',
      'https://github.com/Shubhankart101/Shubhankart101#readme',
    )
    expect(screen.getByRole('link', { name: /static github pages backup/i })).toHaveAttribute(
      'href',
      'https://shubhankart101.github.io/Shubhankart101/',
    )

    rerender(<RecoveryPage code="500" />)
    expect(screen.getByRole('heading', { name: /deployment hit a snag/i })).toBeInTheDocument()
  })

  it('loads the profile and project list from the API', async () => {
    render(<Portfolio />)
    expect(await screen.findByRole('heading', { name: 'Shubhankar Thapliyal' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'View details for CollabDocs' })).toBeInTheDocument()
    expect(getProfile).toHaveBeenCalledOnce()
    expect(getProjects).toHaveBeenCalledWith(expect.objectContaining({ category: 'All' }))
  })

  it('limits selected work and persists clean mode', async () => {
    const user = userEvent.setup()
    const manyProjects = Array.from({ length: 11 }, (_, index) => ({
      title: `Demo ${index + 1}`, slug: `Demo-${index + 1}`, summary: 'Delivery tooling.',
      description: 'Project details.', category: 'Automation', stack: ['Python'],
      repo_url: `https://github.com/Shubhankart101/Demo-${index + 1}`, demo_url: '',
    }))
    getProjects.mockResolvedValue(manyProjects)
    render(<Portfolio />)

    expect(await screen.findByRole('button', { name: 'View details for Demo 1' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^View details for Demo/ })).toHaveLength(9)
    const showAllProjects = screen.getByRole('button', { name: 'Show all 11 projects' })
    expect(showAllProjects).toHaveAttribute('aria-expanded', 'false')
    await user.click(showAllProjects)
    expect(screen.getAllByRole('button', { name: /^View details for Demo/ })).toHaveLength(11)
    expect(screen.getByRole('button', { name: 'Show fewer projects' })).toHaveAttribute('aria-expanded', 'true')

    const cleanModeToggle = screen.getByRole('button', { name: 'Toggle clean mode' })
    await user.click(cleanModeToggle)
    expect(cleanModeToggle).toHaveAttribute('aria-pressed', 'true')
    expect(window.localStorage.getItem('legacy-clean-mode')).toBe('true')
    expect(document.querySelector('.site-shell')).toHaveAttribute('data-clean-mode', 'true')
    expect(document.documentElement).toHaveAttribute('data-clean-mode', 'true')
  })

  it('keeps the portfolio visible when the API host returns the Netlify SPA fallback', async () => {
    const apiError = new Error('The API returned an invalid response. Check VITE_API_BASE_URL.')
    getProfile.mockRejectedValueOnce(apiError)
    getProjects.mockRejectedValueOnce(apiError)
    render(<Portfolio />)

    expect(await screen.findByRole('heading', { name: 'Shubhankar Thapliyal' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('Check VITE_API_BASE_URL')
  })

  it('switches the delivery stage narrative with accessible tabs', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    const deployTab = screen.getByRole('tab', { name: 'Deploy' })
    await user.click(deployTab)

    expect(deployTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Bring it into the field.')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('customer and operations teams')
  })

  it('shows grouped repository totals and filters per-repository stats', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    const showRepositories = await screen.findByRole('button', { name: 'Show all repositories' })
    expect(showRepositories).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('all-repositories-table')).toHaveAttribute('hidden')
    await user.click(showRepositories)
    expect(await screen.findByRole('heading', { name: 'Every public repository' })).toBeInTheDocument()
    expect(screen.getByText('public repositories')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /filter by python/i })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(4)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by language' }), 'Python')
    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.getByRole('link', { name: 'CloudKit' })).toHaveAttribute('href', githubRepositories[0].url)
    expect(screen.queryByRole('link', { name: 'SiteNotes' })).not.toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by repository type' }), 'fork')
    expect(screen.getAllByRole('row')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'PipelineLab' })).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by language' }), 'All')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by repository type' }), 'archived')
    expect(screen.getAllByRole('row')).toHaveLength(2)
    expect(await screen.findByRole('link', { name: 'SiteNotes' })).toBeInTheDocument()
  })

  it('offers static backups when GitHub statistics cannot load', async () => {
    getGithubRepos.mockRejectedValueOnce(new Error('GitHub API rate limit exceeded'))
    render(<Portfolio />)

    expect(await screen.findByRole('alert')).toHaveTextContent('GitHub API rate limit exceeded')
    expect(screen.getByRole('link', { name: /static github pages backup/i })).toHaveAttribute(
      'href',
      'https://shubhankart101.github.io/Shubhankart101/',
    )
  })

  it('offers the GitHub README when project data is unavailable', async () => {
    getProjects.mockRejectedValueOnce(new Error('Projects are temporarily unavailable.'))
    render(<Portfolio />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Projects are temporarily unavailable.')
    expect(within(screen.getByRole('alert')).getByRole('link', { name: /github readme backup/i })).toHaveAttribute(
      'href',
      'https://github.com/Shubhankart101/Shubhankart101#readme',
    )
  })

  it('searches and filters projects', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)
    await screen.findByRole('button', { name: 'View details for CollabDocs' })

    await user.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'DevTrack')
    expect(await screen.findByRole('button', { name: 'View details for DevTrack' })).toBeInTheDocument()
    await waitFor(() => expect(getProjects).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'DevTrack' })))
    expect(screen.queryByRole('button', { name: 'View details for CollabDocs' })).not.toBeInTheDocument()

    await user.clear(screen.getByRole('searchbox', { name: 'Search projects' }))
    await user.click(screen.getByRole('button', { name: 'API', exact: true }))
    expect(await screen.findByRole('button', { name: 'View details for DevTrack' })).toBeInTheDocument()
    await waitFor(() => expect(getProjects).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'API' })))
  })

  it('shows an empty state when no project matches', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    await user.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'no-such-project')

    expect(await screen.findByText(/no projects match that search/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /view details for/i })).not.toBeInTheDocument()
  })

  it('opens and closes accessible project details', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)
    await user.click(await screen.findByRole('button', { name: 'View details for DevTrack' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /view repository/i })).toHaveAttribute('href', projects[1].repo_url)
    await user.click(screen.getByRole('button', { name: 'Close project details' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('offers the README backup when project detail loading fails', async () => {
    const user = userEvent.setup()
    getProject.mockRejectedValueOnce(new Error('Project details are unavailable.'))
    render(<Portfolio />)

    await user.click(await screen.findByRole('button', { name: 'View details for DevTrack' }))

    const detailError = await screen.findByRole('alert')
    expect(detailError).toHaveTextContent('Project details are unavailable.')
    expect(within(detailError.parentElement).getByRole('link', { name: /profile readme backup/i })).toHaveAttribute(
      'href',
      'https://github.com/Shubhankart101/Shubhankart101#readme',
    )
  })

  it('submits a valid contact form and shows confirmation', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)
    await user.type(screen.getByLabelText('Name'), 'Alex Example')
    await user.type(screen.getByLabelText('Email'), 'alex@example.com')
    await user.type(screen.getByLabelText('What are you working on?'), 'We need help improving a cloud delivery platform.')
    await user.click(screen.getByRole('button', { name: /send message/i }))
    expect(await screen.findByRole('status')).toHaveTextContent(/message received/i)
    expect(createContact).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alex Example', email: 'alex@example.com' }))
    expect(screen.getByLabelText('Name')).toHaveValue('')
  })

  it('shows contact API errors without losing the form input', async () => {
    createContact.mockRejectedValueOnce(new Error('Email is temporarily unavailable.'))
    render(<Portfolio />)
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex Example' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'alex@example.com' } })
    fireEvent.change(screen.getByLabelText('What are you working on?'), { target: { value: 'We need help improving a cloud delivery platform.' } })
    fireEvent.submit(screen.getByLabelText('What are you working on?').closest('form'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email is temporarily unavailable.')
    expect(screen.getByLabelText('Name')).toHaveValue('Alex Example')
    expect(within(screen.getByLabelText('What are you working on?').closest('form')).getByRole('link', { name: /static github pages backup/i })).toHaveAttribute(
      'href',
      'https://shubhankart101.github.io/Shubhankart101/',
    )
  })

  it('exposes resume download and native contact constraints', () => {
    render(<Portfolio />)

    expect(screen.getByRole('link', { name: /resume/i })).toHaveAttribute('href', '/api/resume/')
    expect(screen.getByLabelText('Name')).toBeRequired()
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('What are you working on?')).toHaveAttribute('minLength', '20')
  })

  it('controls Spotify playback, seeking, and track switching interactively', async () => {
    const listeners = {}
    const controller = {
      togglePlay: vi.fn(),
      play: vi.fn(),
      pause: vi.fn(),
      seek: vi.fn(),
      loadUri: vi.fn(),
      destroy: vi.fn(),
      addListener: vi.fn((event, handler) => {
        listeners[event] = handler
      }),
    }
    window.SpotifyIframeApi = {
      createController: vi.fn((_host, _opts, cb) => cb(controller)),
    }
    getSpotifyData.mockResolvedValueOnce({
      configured: true,
      rangeLabel: 'LAST 4 WEEKS',
      nowPlaying: {
        isPlaying: true,
        track: {
          id: 'trk1',
          uri: 'spotify:track:trk1',
          name: 'Adhoora.',
          artists: 'The Yellow Diary',
          album: 'Izaafa',
          durationMs: 240000,
          imageUrl: '',
          url: 'https://open.spotify.com/track/trk1',
        },
      },
      lastPlayed: null,
      topTracks: [
        {
          id: 'trk2',
          uri: 'spotify:track:trk2',
          name: 'Choo Lo',
          artists: 'The Local Train',
          album: 'Aalas Ka Pedh',
          durationMs: 233000,
          imageUrl: '',
          url: 'https://open.spotify.com/track/trk2',
        },
      ],
    })

    const user = userEvent.setup()
    render(<Portfolio />)

    expect(await screen.findByRole('heading', { name: 'Adhoora.' })).toBeInTheDocument()
    await waitFor(() => expect(window.SpotifyIframeApi.createController).toHaveBeenCalledOnce())

    const playButton = screen.getByRole('button', { name: 'Play track' })
    await user.click(playButton)
    expect(controller.togglePlay).toHaveBeenCalledOnce()

    listeners.playback_update({
      data: { isPaused: false, position: 30000, duration: 240000, playingURI: 'spotify:track:trk1' },
    })
    expect(await screen.findByRole('button', { name: 'Pause track' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Forward 15 seconds' }))
    expect(controller.seek).toHaveBeenCalledWith(45)

    await user.click(screen.getByRole('button', { name: 'Rewind 15 seconds' }))
    expect(controller.seek).toHaveBeenCalledWith(30)

    fireEvent.change(screen.getByRole('slider', { name: 'Seek track position' }), { target: { value: '95' } })
    expect(controller.seek).toHaveBeenCalledWith(95)

    await user.click(screen.getByRole('button', { name: 'Next track' }))
    expect(controller.loadUri).toHaveBeenCalledWith('spotify:track:trk2')
    expect(controller.play).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Choo Lo' })).toBeInTheDocument()

    delete window.SpotifyIframeApi
  })

  it('opens project disks from the desk and runs MacTerminal commands', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    await user.click(await screen.findByRole('button', { name: 'Insert DevTrack disk' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close project details' }))

    await user.click(screen.getByRole('button', { name: 'Terminal' }))
    const terminal = screen.getByRole('textbox', { name: 'Terminal command' })
    await user.type(terminal, 'sudo rm -rf /{Enter}')
    expect(screen.getByText('Just kidding. Everything is still here.')).toBeInTheDocument()

    await user.type(terminal, 'exit{Enter}')
    expect(screen.queryByRole('textbox', { name: 'Terminal command' })).not.toBeInTheDocument()
  })

  it('filters credentials, cross-filters projects by skill, and jumps via command palette', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    await user.click(screen.getByRole('button', { name: 'Next →' }))
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Make the change legible.')

    await user.click(screen.getByRole('button', { name: /github copilot.*terraform/i }))
    expect(screen.getByText('Microsoft Certified: GitHub Copilot (GH-300)')).toBeInTheDocument()
    expect(screen.queryByText('Microsoft Certified: DevOps Engineer Expert')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /cloud & ai runbooks/i }))
    await user.click(screen.getByRole('button', { name: /aks exit code 137/i }))
    expect(screen.getByText(/termination reason \(OOMKilled\)/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /interactive skill filter/i }))
    await user.click(within(document.getElementById('credentials')).getByRole('button', { name: /terraform/i }))
    await waitFor(() => expect(getProjects).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'Terraform' })))

    await user.click(screen.getByRole('button', { name: /open quick jump palette/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Filter quick jump commands' }), 'DevTrack')
    await user.click(await screen.findByRole('button', { name: /inspect devtrack/i }))
    expect(await screen.findByRole('heading', { name: 'DevTrack' })).toBeInTheDocument()
  })

  it('switches symmetrically between the new 3D desk view and legacy classic view', async () => {
    const user = userEvent.setup()
    const uaSpy = vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0')
    const ctxSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({})
    window.history.replaceState({}, '', '/')
    try {
      render(<Portfolio />)

      // Starts on the new view log-on screen, can switch cleanly to legacy view.
      await user.click(screen.getByRole('link', { name: /legacy view/i }))
      expect(window.location.search).toContain('classic=1')
      expect(await screen.findByRole('heading', { name: /selected work/i })).toBeInTheDocument()

      // From legacy view, switches symmetrically right back to the new 3D view.
      await user.click(screen.getByRole('button', { name: /switch to new 3d desk view/i }))
      expect(window.location.search).not.toContain('classic')
      expect(await screen.findByTestId('mock-desk-stage')).toBeInTheDocument()

      // Inside the 3D desk view, the matching Legacy view button switches back again.
      await user.click(screen.getByRole('button', { name: /legacy view/i }))
      expect(window.location.search).toContain('classic=1')
      expect(await screen.findByRole('heading', { name: /selected work/i })).toBeInTheDocument()
    } finally {
      window.history.replaceState({}, '', '/')
      uaSpy.mockRestore()
      ctxSpy.mockRestore()
    }
  })

  it('does not stick on loading when re-selecting an active category or clearing quick jump query on close', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    expect(await screen.findByText('Showing 2 of 2 featured repositories')).toBeInTheDocument()

    // Clicking an already-active category pill must not freeze on "Loading selected work...".
    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.queryByText('Loading selected work...')).not.toBeInTheDocument()
    expect(screen.getByText('Showing 2 of 2 featured repositories')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'API' }))
    expect(await screen.findByText('Showing 1 of 1 featured repositories')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'API' }))
    expect(screen.queryByText('Loading selected work...')).not.toBeInTheDocument()
    expect(screen.getByText('Showing 1 of 1 featured repositories')).toBeInTheDocument()

    // Closing the command palette resets any leftover search filter before reopening.
    await user.click(screen.getByRole('button', { name: /open quick jump palette/i }))
    await user.type(screen.getByRole('searchbox', { name: 'Filter quick jump commands' }), 'DevTrack')
    expect(screen.queryByRole('button', { name: /selected work & projects/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close quick jump' }))

    await user.click(screen.getByRole('button', { name: /open quick jump palette/i }))
    expect(screen.getByRole('searchbox', { name: 'Filter quick jump commands' })).toHaveValue('')
    expect(screen.getByRole('button', { name: /selected work & projects/i })).toBeInTheDocument()
  })

  it('does not deadlock Spotify embed initialization if a track is selected before SDK loads', async () => {
    delete window.SpotifyIframeApi
    const user = userEvent.setup()
    const controller = {
      togglePlay: vi.fn(),
      play: vi.fn(),
      pause: vi.fn(),
      seek: vi.fn(),
      loadUri: vi.fn(),
      destroy: vi.fn(),
      addListener: vi.fn(),
    }
    const createController = vi.fn((_host, _opts, cb) => cb(controller))
    getSpotifyData.mockResolvedValueOnce({
      configured: true,
      rangeLabel: 'LAST 4 WEEKS',
      nowPlaying: null,
      lastPlayed: { id: 'trk1', uri: 'spotify:track:trk1', name: 'Adhoora.', artists: 'The Yellow Diary', durationMs: 240000 },
      topTracks: [{ id: 'trk2', uri: 'spotify:track:trk2', name: 'Choo Lo', artists: 'The Local Train', durationMs: 233000 }],
    })

    try {
      render(<Portfolio />)
      const secondTrack = await screen.findByRole('button', { name: /choo lo/i })
      await user.click(secondTrack)

      await act(async () => {
        window.onSpotifyIframeApiReady?.({ createController })
      })

      await waitFor(() => expect(createController).toHaveBeenCalledOnce())
      expect(screen.getByRole('button', { name: 'Pause track' })).toBeEnabled()
    } finally {
      delete window.SpotifyIframeApi
      document.querySelector('script[src="https://open.spotify.com/embed/iframe-api/v1"]')?.remove()
    }
  })

  it('renders Case Study highlights in ProjectDialog, inline Resume modal, and contact mailto relay fallback', async () => {
    const user = userEvent.setup()
    const relayError = new Error('Direct relay is unconfigured in static hosting.')
    relayError.mailtoUrl = 'mailto:shubhankar.thapliyal@gmail.com?subject=Inquiry'
    createContact.mockRejectedValueOnce(relayError)

    render(<Portfolio />)

    // ProjectDialog includes structured Problem / Architecture / Outcome highlights.
    await user.click(await screen.findByRole('button', { name: 'View details for DevTrack' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Problem')).toBeInTheDocument()
    expect(within(dialog).getByText('Architecture')).toBeInTheDocument()
    expect(within(dialog).getByText('Outcome')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close project details' }))

    // Inline Interactive Resume modal opens cleanly from Experience section and switches role lenses/tabs.
    await user.click(screen.getByRole('button', { name: 'Preview CV' }))
    const cvDialog = await screen.findByRole('dialog')
    expect(within(cvDialog).getByRole('heading', { name: /shubhankar thapliyal/i })).toBeInTheDocument()
    expect(cvDialog).toHaveTextContent(/GSM and Communication - Airtel/i)
    expect(cvDialog).toHaveTextContent(/Reading Technical Books, Horology, Motorcycle Restoration/i)
    expect(cvDialog).not.toHaveTextContent(/Microsoft Certified Trainer/i)
    await user.click(within(cvDialog).getByRole('button', { name: /microsoft fde/i }))
    expect(within(cvDialog).getByRole('status')).toHaveTextContent(/Wipro First Cohort/i)
    await user.click(within(cvDialog).getByRole('button', { name: /full profile/i }))
    await user.click(within(cvDialog).getByRole('tab', { name: /case studies \(7\)/i }))
    expect(within(cvDialog).getByText(/Ansible Playbook Generator \| US Bank/i)).toBeInTheDocument()
    expect(within(cvDialog).getByText(/CI\/CD Automation for PHP Web Application Using Jenkins and Docker/i)).toBeInTheDocument()
    await user.click(within(cvDialog).getByRole('tab', { name: /credentials \(17\)/i }))
    expect(within(cvDialog).getByText(/Microsoft Certified: GitHub Copilot \(GH-300\)/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close resume preview' }))

    // Contact submission falling back to mailto relay exposes prefilled email action.
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex Example' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'alex@example.com' } })
    fireEvent.change(screen.getByLabelText('What are you working on?'), { target: { value: 'Looking for platform engineering help on AKS.' } })
    fireEvent.submit(screen.getByLabelText('What are you working on?').closest('form'))

    expect(await screen.findByRole('link', { name: /open prefilled email/i })).toHaveAttribute('href', relayError.mailtoUrl)
  })

  it('supports Architecture Map topology filtering, CommandPalette concierge, Guestbook signing, and live platform badge', async () => {
    const user = userEvent.setup()
    render(<Portfolio />)

    // Footer renders live platform deployment badge.
    expect(await screen.findByLabelText(/live platform deployment status/i)).toHaveTextContent('ONLINE · abc1234')

    // Architecture Map switches README-aligned pillars and opens mapped repositories.
    const archSection = document.getElementById('architecture')
    await user.click(within(archSection).getByRole('button', { name: /cloud, devops & msfde labs/i }))
    expect(within(archSection).getByText(/msfde-uc004-healthcare-lab/i)).toBeInTheDocument()
    await user.click(within(archSection).getByRole('button', { name: /python, django & fastapi/i }))
    await user.click(within(within(archSection).getByRole('region', { name: /python, django & fastapi/i })).getByRole('button', { name: /devtrack/i }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'DevTrack' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close project details' }))

    // CommandPalette inline Ask My Work concierge answers portfolio queries.
    await user.click(screen.getByRole('button', { name: /quick jump/i }))
    const palette = await screen.findByRole('dialog')
    await user.type(within(palette).getByRole('searchbox'), 'Django')
    expect(within(palette).getByText(/Ask My Work/i)).toBeInTheDocument()
    expect(within(palette).getByRole('button', { name: /CollabDocs/i })).toBeInTheDocument()
    await user.click(within(palette).getByRole('button', { name: /close quick jump/i }))

    // Guestbook form submits signature and updates the log.
    await user.type(screen.getByLabelText('Visitor name'), 'Priya')
    await user.type(screen.getByLabelText('Guestbook note'), 'Great Terraform architecture overview!')
    await user.click(screen.getByRole('button', { name: /sign guestbook/i }))
    expect(await screen.findByText('Great Terraform architecture overview!')).toBeInTheDocument()
  })

  it('supports Trace Stepper in ProjectDialog, Interactive Outage Simulator, Meta-Ops Telemetry Drawer, and Role Spotlight deep link', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/?classic=1&role=fde')
    try {
      render(<Portfolio />)

      // Role spotlight banner renders from URL parameter.
      expect(await screen.findByText(/Tailored Spotlight: Forward Deployment Engineering/i)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Clear spotlight' }))

      // Live hero stats reflect synced repository & experience counts.
      const highlights = screen.getByLabelText('Career highlights')
      expect(highlights).toHaveTextContent('3 repos · 460+ contribs')
      expect(highlights).toHaveTextContent('60% less scripting')
      expect(highlights).toHaveTextContent('17 verified (FDE + GH-300)')
      expect(highlights).toHaveTextContent('8+ yrs')

      // ProjectDialog renders interactive execution trace stepper.
      await user.click(await screen.findByRole('button', { name: 'View details for DevTrack' }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByLabelText('Execution trace stepper')).toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', { name: 'Next step' }))
      expect(within(dialog).getByText(/Executed core Python workflow/i)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Close project details' }))

      // Credentials & Lab outage drill supports all 10 live scenarios and CLI resolution.
      await user.click(screen.getByRole('button', { name: /cloud & ai runbooks/i }))
      await user.click(screen.getByRole('button', { name: 'Simulate 3AM Outage' }))
      expect(screen.getByRole('status')).toHaveTextContent(/keyvault-prod firewall drifted/i)
      await user.click(screen.getByRole('button', { name: 'Inspect Logs / Diff' }))
      expect(screen.getByRole('status')).toHaveTextContent(/Refreshing Terraform state/i)
      await user.click(screen.getByRole('button', { name: 'Apply Remediation' }))
      expect(screen.getByRole('status')).toHaveTextContent(/INCIDENT RESOLVED/i)
      await user.click(screen.getByRole('button', { name: /kv msi 401/i }))
      await user.type(screen.getByLabelText(/run live triage command/i), 'resolve{enter}')
      expect(screen.getByRole('status')).toHaveTextContent(/RBAC KeyVaultSecretsUser bound/i)

      // Meta-Ops telemetry drawer opens from footer live status button.
      await user.click(screen.getByRole('button', { name: /live platform deployment status/i }))
      const opsDialog = await screen.findByRole('dialog')
      expect(within(opsDialog).getByRole('heading', { name: /how this portfolio runs in production/i })).toBeInTheDocument()
      expect(within(opsDialog).getByText('Deploy Azure SWA')).toBeInTheDocument()
      await user.click(within(opsDialog).getByRole('button', { name: /close telemetry panel/i }))

      // Legacy View dynamically updates background shift & weather and controls office audio.
      const shell = document.querySelector('.site-shell')
      await user.click(within(screen.getByRole('group', { name: 'Legacy time of day' })).getByRole('button', { name: 'Dusk' }))
      await user.click(within(screen.getByRole('group', { name: 'Legacy weather' })).getByRole('button', { name: 'Snow' }))
      expect(shell).toHaveAttribute('data-time-period', 'dusk')
      expect(shell).toHaveAttribute('data-weather', 'snow')
      expect(shell.querySelector('.legacy-atmosphere-canvas')).toBeInTheDocument()

      await user.click(within(screen.getByRole('group', { name: 'Legacy office audio' })).getByRole('button', { name: '80s Office Loop' }))
      expect(screen.getByRole('button', { name: 'Toggle legacy office audio' })).toHaveAttribute('aria-pressed', 'true')
      await user.click(within(screen.getByRole('group', { name: 'Legacy office audio' })).getByRole('button', { name: 'Audio Off' }))
      expect(screen.getByRole('button', { name: 'Toggle legacy office audio' })).toHaveAttribute('aria-pressed', 'false')
    } finally {
      window.history.replaceState({}, '', '/')
    }
  })

  it('drives the shared atmosphere from Legacy keyboard shortcuts and copies a scene link', async () => {
    const user = userEvent.setup()
    window.history.replaceState({}, '', '/?classic=1')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    try {
      sound.setEnvironment({ timeMode: 'auto', weather: 'auto' })
      render(<Portfolio />)
      const shell = document.querySelector('.site-shell')

      await user.keyboard('t')
      expect(sound.getEnvironment().timeMode).toBe('morning')
      await user.keyboard('w')
      expect(sound.getEnvironment().weatherMode).toBe('clear')
      expect(within(screen.getByRole('group', { name: 'Legacy time of day' })).getByRole('button', { name: 'Morning' })).toHaveAttribute('aria-pressed', 'true')
      expect(shell).toHaveAttribute('data-time-period', 'morning')

      await user.keyboard('m')
      expect(sound.isMuted()).toBe(true)
      await user.keyboard('m')
      expect(sound.isMuted()).toBe(false)

      await user.click(screen.getByRole('button', { name: 'Copy scene link' }))
      expect(writeText).toHaveBeenCalledTimes(1)
      const copied = new URL(writeText.mock.calls[0][0])
      expect(copied.searchParams.get('time')).toBe('morning')
      expect(copied.searchParams.get('weather')).toBe('clear')
      expect(await screen.findByText('Scene link copied')).toBeInTheDocument()
    } finally {
      sound.setEnvironment({ timeMode: 'auto', weather: 'auto' })
      window.history.replaceState({}, '', '/')
    }
  })
})
