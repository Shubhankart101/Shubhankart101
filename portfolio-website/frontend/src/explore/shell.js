import { about, career, credentials } from './content.js'

// A small shell over a virtual file system for MacTerminal.
export const HOME = '/Users/shubhankar'

const crashLines = [
  'removing /Users/shubhankar/Pipelines ...... done',
  'removing /Users/shubhankar/Terraform ...... done',
  'removing /Users/shubhankar/Projects ....... done',
  'removing /dev/coffee ............ failed (still in use)',
  '',
  'Sorry, a system error occurred.',
  '"Finder" unexpectedly quit. Error type 11:',
  'portfolio not found. Restarting...',
  '',
  'Just kidding. Everything is still here.',
  'Production is fine. Please never try that on a real server.',
]

const dir = (children) => ({ type: 'dir', children })
const text = (body) => ({ type: 'file', body })

export function buildFileSystem(projects = []) {
  const projectFiles = Object.fromEntries(projects.slice(0, 16).map((project) => [`${project.slug}.disk`, { type: 'disk', slug: project.slug, body: `${project.title}\n${project.summary}\nStack: ${project.stack.join(', ')}` }]))
  const careerFiles = Object.fromEntries(career.map((item) => [`${item.year}-${item.org}.txt`, text(`${item.role} · ${item.org} (${item.year})\n${item.detail}`)]))
  return dir({
    Users: dir({
      shubhankar: dir({
        'About.txt': text(`${about.name}\n${about.role} · ${about.location}\n\n${about.bio}`),
        Career: dir(careerFiles),
        Projects: dir(projectFiles),
        'Credentials.txt': text(credentials.join('\n')),
        'Resume.pdf': { type: 'pdf' },
      }),
    }),
    dev: dir({ coffee: text('☕ brewing... (in use)') }),
  })
}

export function resolvePath(cwd, path = '') {
  const raw = path.startsWith('~') ? HOME + path.slice(1) : path.startsWith('/') ? path : `${cwd}/${path}`
  const parts = []
  for (const part of raw.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
  }
  return `/${parts.join('/')}`
}

export function getNode(fs, path) {
  let node = fs
  for (const part of path.split('/').filter(Boolean)) {
    const key = node?.type === 'dir' && Object.keys(node.children).find((name) => name.toLowerCase() === part.toLowerCase())
    if (!key) return null
    node = node.children[key]
  }
  return node
}

export function prompt(cwd) {
  return `shubhankar@macintosh:${cwd.startsWith(HOME) ? `~${cwd.slice(HOME.length)}` : cwd}$`
}

export function runShell(input, { cwd = HOME, projects = [], profile = {} } = {}) {
  const fs = buildFileSystem(projects)
  const line = input.trim().replace(/\s+/g, ' ')
  const [command = '', ...args] = line.split(' ')
  const result = (lines, extra = {}) => ({ cwd, lines, ...extra })

  switch (command.toLowerCase()) {
    case '':
      return result([])
    case 'help':
      return result(['ls · cd · pwd · cat <file> · open <file|project> · whoami · uname · date · echo · clear · exit'])
    case 'whoami':
      return result([`shubhankar — ${about.role}, ${about.location}`])
    case 'uname':
      return result(['System 7.5.3 (DevOps edition) · 68k · uptime: 8 years'])
    case 'pwd':
      return result([cwd])
    case 'date':
      return result([new Date().toString()])
    case 'echo':
      return result([args.join(' ')])
    case 'clear':
      return result([], { action: { type: 'clear' } })
    case 'exit':
      return result([], { action: { type: 'exit' } })
    case 'ls': {
      const path = resolvePath(cwd, args[0] ?? '.')
      const node = getNode(fs, path)
      if (!node) return result([`ls: ${args[0]}: No such file or directory`])
      if (node.type !== 'dir') return result([path.split('/').pop()])
      return result([Object.entries(node.children).map(([name, child]) => (child.type === 'dir' ? `${name}/` : name)).join('  ')])
    }
    case 'cd': {
      const path = resolvePath(cwd, args[0] ?? HOME)
      const node = getNode(fs, path)
      if (!node) return result([`cd: no such file or directory: ${args[0]}`])
      if (node.type !== 'dir') return result([`cd: not a directory: ${args[0]}`])
      return { cwd: path, lines: [] }
    }
    case 'cat': {
      if (!args[0]) return result(['usage: cat <file>'])
      const node = getNode(fs, resolvePath(cwd, args[0]))
      if (!node) return result([`cat: ${args[0]}: No such file or directory`])
      if (node.type === 'dir') return result([`cat: ${args[0]}: Is a directory`])
      if (node.type === 'pdf') return result(['Binary file. Try: open Resume.pdf'])
      return result(node.body.split('\n'))
    }
    case 'open': {
      const name = args.join(' ')
      if (!name) return result(['usage: open <file|project>'])
      const node = getNode(fs, resolvePath(cwd, name))
      const project = node?.type === 'disk'
        ? projects.find((item) => item.slug === node.slug)
        : projects.find((item) => [item.slug, item.title].some((value) => value.toLowerCase() === name.toLowerCase().replace(/\.disk$/, '')))
      if (project) return result([`Inserting ${project.title}.disk ...`], { action: { type: 'openProject', slug: project.slug } })
      if (node?.type === 'pdf') return result(['Opening Resume.pdf ...'], { action: { type: 'openResume' } })
      if (node?.type === 'dir') return result([`Opening ${name} ...`], { action: { type: 'openWindow', id: name.split('/').pop().toLowerCase() } })
      if (node?.type === 'file') return result(node.body.split('\n'))
      return result([`open: ${name}: not found`])
    }
    case 'contact':
      return result([profile.email, profile.linkedin].filter(Boolean))
    case 'sudo':
      if (/^sudo rm -rf? ?\/?/.test(line) && line.includes('-rf')) return result(crashLines)
      return result(['sudo: nice try. This incident will be reported to /dev/null.'])
    case 'rm':
      return result([line.includes('-rf') ? 'rm: refused.' : 'rm: permission denied. Nice try.'])
    default:
      return result([`command not found: ${command}. Try "help".`])
  }
}
