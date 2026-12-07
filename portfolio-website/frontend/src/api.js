export const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
export const hasConfiguredApi = Boolean(import.meta.env.VITE_API_BASE_URL?.trim()) || import.meta.env.MODE === 'development'
export const hasContactEndpoint = hasConfiguredApi || import.meta.env.BASE_URL === '/'
const invalidResponseMessage = 'The API returned an invalid response. Check VITE_API_BASE_URL.'
async function loadStaticProjects(signal) {
  const response = await fetch(`${import.meta.env.BASE_URL}projects.json`, { signal })
  if (!response.ok) throw new Error('The static project catalog is unavailable.')
  const projects = await response.json()
  if (!Array.isArray(projects)) throw new Error('The static project catalog is invalid.')
  return projects
}

function filterStaticProjects(projects, { q, category }) {
  const query = q.trim().toLowerCase()
  return projects.filter((project) => {
    const matchesQuery = `${project.title} ${project.summary} ${project.category} ${project.stack.join(' ')}`
      .toLowerCase()
      .includes(query)
    return matchesQuery && (category === 'All' || project.category === category)
  })
}

function extractErrorMessage(value) {
  if (typeof value === 'string') return value.trim() || null
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = extractErrorMessage(item)
      if (found) return found
    }
    return null
  }
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value)) {
      const found = extractErrorMessage(nested)
      if (found) return found
    }
  }
  return null
}

async function request(path, { signal, ...options } = {}) {
  const response = await fetch(`${apiBaseUrl}/${path}`, {
    ...options,
    signal,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  let payload = null
  if (response.status !== 204) {
    try {
      payload = await response.json()
    } catch {
      if (response.ok) throw new Error(invalidResponseMessage)
    }
  }

  if (!response.ok) {
    const err = new Error(extractErrorMessage(payload) || 'Something went wrong. Please try again.')
    if (payload && typeof payload === 'object') {
      if (typeof payload.code === 'string') err.code = payload.code
      if (typeof payload.mailtoUrl === 'string') err.mailtoUrl = payload.mailtoUrl
    }
    throw err
  }
  if (response.status !== 204 && payload === null) {
    throw new Error(invalidResponseMessage)
  }
  return payload
}

function requireObject(payload, resource) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error(`The ${resource} API returned an invalid response.`)
  }
  return payload
}

export function getProfile({ signal } = {}) {
  return request('profile/', { signal }).then((profile) => requireObject(profile, 'Profile'))
}

export async function loadStaticProfile({ signal, cache = 'default' } = {}) {
  const response = await fetch(`${import.meta.env.BASE_URL}profile.json`, { signal, cache })
  if (!response.ok) throw new Error('Static profile snapshot is unavailable.')
  const payload = await response.json().catch(() => null)
  return requireObject(payload, 'Profile')
}

export async function loadStaticGithubRepos({ signal, cache = 'default' } = {}) {
  const response = await fetch(`${import.meta.env.BASE_URL}repos.json`, { signal, cache })
  if (!response.ok) throw new Error('Static repository snapshot is unavailable.')
  const payload = await response.json().catch(() => null)
  if (!Array.isArray(payload)) throw new Error('Static repository snapshot is invalid.')
  return payload
}

export function getProjects({ q = '', category = 'All', signal } = {}) {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  if (category !== 'All') params.set('category', category)
  const query = params.size ? `?${params}` : ''
  return request(`projects/${query}`, { signal })
    .then((projects) => {
      if (!Array.isArray(projects)) throw new Error('The projects API returned an invalid response.')
      return projects
    })
    .catch((error) => {
      if (hasConfiguredApi || error.name === 'AbortError') throw error
      return loadStaticProjects(signal).then((projects) => filterStaticProjects(projects, { q, category }))
    })
}

export function getProject(slug, { signal } = {}) {
  return request(`projects/${encodeURIComponent(slug)}/`, { signal })
    .then((project) => requireObject(project, 'Project'))
    .catch(async (error) => {
      if (hasConfiguredApi || error.name === 'AbortError') throw error
      const projects = await loadStaticProjects(signal)
      const project = projects.find((item) => item.slug === slug)
      if (!project) throw error
      return project
    })
}

export function createContact(values) {
  return request('contact/', { method: 'POST', body: JSON.stringify(values) })
}

export async function getGithubRepos({ signal } = {}) {
  const repos = []
  let page = 1

  while (true) {
    const url = `https://api.github.com/users/Shubhankart101/repos?per_page=100&page=${page}&sort=full_name`
    const response = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    })
    const payload = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(payload?.message || 'GitHub repository statistics are temporarily unavailable.')
    }
    if (!Array.isArray(payload)) {
      throw new Error('GitHub returned an unexpected repository list.')
    }

    repos.push(...payload.map((repo) => ({
      name: repo.name,
      url: repo.html_url,
      description: repo.description || 'No repository description provided.',
      language: repo.language || 'Other',
      stars: Number(repo.stargazers_count || 0),
      forks: Number(repo.forks_count || 0),
      watchers: Number(repo.watchers_count || 0),
      openIssues: Number(repo.open_issues_count || 0),
      updatedAt: repo.updated_at,
      isFork: Boolean(repo.fork),
      isArchived: Boolean(repo.archived),
    })))

    if (payload.length < 100) break
    page += 1
  }

  return repos
}

export async function getSpotifyData({ signal } = {}) {
  try {
    const liveResponse = await fetch('/spotify.svg?format=json', { signal })
    if (liveResponse.ok) {
      const payload = await liveResponse.json().catch(() => null)
      if (
        payload &&
        typeof payload === 'object' &&
        !Array.isArray(payload) &&
        (payload.configured || (Array.isArray(payload.topTracks) && payload.topTracks.length > 0))
      ) {
        return payload
      }
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
  }

  const staticResponse = await fetch(`${import.meta.env.BASE_URL}spotify.json`, { signal })
  if (!staticResponse.ok) {
    throw new Error('Spotify listening activity is temporarily unavailable.')
  }
  const snapshot = await staticResponse.json().catch(() => null)
  return requireObject(snapshot, 'Spotify')
}

const LOCAL_GUESTBOOK_KEY = 'shubhankar-guestbook-local-v1'
const DEFAULT_GUESTBOOK = [
  {
    id: 'seed-1',
    author: 'Desk Monitor',
    badge: 'SYSTEM 7',
    note: 'Production is steady. Try Deploy Ops on the CRT or run neofetch in MacTerminal.',
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'seed-2',
    author: 'ST-FM Radio',
    badge: 'ON REPEAT',
    note: 'Pull a floppy from the orange rack to inspect any featured architecture breakdown.',
    createdAt: '2026-12-02T14:30:00Z',
  },
]

function readLocalGuestbook() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_GUESTBOOK
    const saved = JSON.parse(window.localStorage.getItem(LOCAL_GUESTBOOK_KEY) || 'null')
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_GUESTBOOK
  } catch {
    return DEFAULT_GUESTBOOK
  }
}

function saveLocalGuestbook(list) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_GUESTBOOK_KEY, JSON.stringify(list.slice(0, 30)))
    }
  } catch {
    // Ignore storage error
  }
}

export async function getGuestbook({ signal } = {}) {
  try {
    const res = await fetch('/api/guestbook', { signal })
    if (res.ok) {
      const payload = await res.json().catch(() => null)
      if (Array.isArray(payload?.entries)) return payload.entries
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
  }
  return readLocalGuestbook()
}

export async function addGuestbookEntry(values) {
  const author = String(values?.author || '').trim()
  const badge = String(values?.badge || '').trim() || 'VISITOR'
  const note = String(values?.note || '').trim()
  if (!author || author.length > 40) throw new Error('Name must be 1 to 40 characters.')
  if (note.length < 4 || note.length > 180) throw new Error('Note must be 4 to 180 characters.')

  try {
    const res = await fetch('/api/guestbook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, badge, note }),
    })
    const payload = await res.json().catch(() => null)
    if (res.ok && Array.isArray(payload?.entries)) {
      saveLocalGuestbook(payload.entries)
      return payload.entries
    }
    if (res.status >= 400 && res.status < 500) {
      throw new Error(extractErrorMessage(payload) || 'Could not save guestbook note.')
    }
  } catch (error) {
    if (error?.message && error.message !== 'Failed to fetch') {
      // Fall through only on network failure / 404 static dev; rethrow explicit validation errors
      if (/characters|Too many|guestbook/i.test(error.message)) throw error
    }
  }

  const next = [
    { id: `local-${Date.now()}`, author, badge, note, createdAt: new Date().toISOString() },
    ...readLocalGuestbook(),
  ]
  saveLocalGuestbook(next)
  return next
}

export async function getPlatformStatus({ signal } = {}) {
  try {
    const response = await fetch('https://api.github.com/repos/Shubhankart101/Shubhankart101/commits?per_page=1', {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (response.ok) {
      const commits = await response.json().catch(() => null)
      const latest = Array.isArray(commits) ? commits[0] : null
      if (latest?.sha) {
        return {
          status: 'ONLINE',
          sha: latest.sha.slice(0, 7),
          updatedAt: latest.commit?.author?.date || '',
        }
      }
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
  }
  return { status: 'ONLINE', sha: 'main', updatedAt: '' }
}

export async function getWorkflowHealth({ signal } = {}) {
  try {
    const response = await fetch('https://api.github.com/repos/Shubhankart101/Shubhankart101/actions/runs?per_page=5', {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (response.ok) {
      const payload = await response.json().catch(() => null)
      if (Array.isArray(payload?.workflow_runs)) {
        return payload.workflow_runs.slice(0, 5).map((run) => ({
          id: String(run.id),
          name: run.name,
          status: run.status,
          conclusion: run.conclusion || run.status,
          headBranch: run.head_branch,
          url: run.html_url,
        }))
      }
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
  }
  return []
}

export async function getContributions({ signal } = {}) {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}contributions.json`, { signal })
    if (response.ok) {
      const data = await response.json().catch(() => null)
      if (data && Array.isArray(data.weeks)) return data
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw error
  }
  return null
}
