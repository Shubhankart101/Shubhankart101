import { answerPortfolioQuestion } from '../data/concierge.js'
import { about, career, credentials } from './content.js'
import { getIncidentScenario, INCIDENT_LEARN_VERBS, INCIDENT_SCENARIOS, runIncidentCommand } from './incidents.js'
import { DESK_SECRETS, readUnlockedSecrets } from './secrets.js'

// A small shell over a virtual file system for MacTerminal.
export const HOME = '/Users/shubhankar'

const COMMAND_NAMES = [
  'ls', 'cd', 'pwd', 'cat', 'open', 'tree', 'man', 'ask', 'secrets', 'guestbook', 'status',
  'drill', 'pager', 'inspect', 'metrics', 'drain', 'failover', 'resolve', 'rollback', 'telemetry', 'mainframe', 'screensaver',
  'whoami', 'uname', 'neofetch', 'date', 'echo', 'contact',
  'terraform', 'kubectl', 'az', 'gh', 'clear', 'exit',
]

const MAN_PAGES = {
  ls: 'ls [path] — list files and directories',
  cd: 'cd [dir] — change working directory (defaults to ~)',
  cat: 'cat <file> — print file contents (try cat /dev/coffee)',
  open: 'open <project|file|dir> — open project floppy, Resume, or window',
  tree: 'tree — display virtual workstation hierarchy',
  man: 'man <command> — show command reference',
  ask: 'ask "<question>" — ask the portfolio concierge about stack, projects, or experience',
  secrets: 'secrets — inspect unlocked 3D desk secrets checklist',
  guestbook: 'guestbook — open the retro Guestbook window',
  status: 'status — show live platform & catalog health summary',
  drill: 'drill [id] — simulate a live-site outage (aks-oom | tf-drift | cert-expiry | dns-split | db-deadlock | rag-loop)',
  pager: 'pager — check active PagerDuty alert details',
  inspect: 'inspect — inspect logs / Terraform diff for active incident',
  metrics: 'metrics — show live latency & resource telemetry for active incident',
  drain: 'drain — drain unhealthy instances or free lock contention',
  failover: 'failover — shift traffic to standby zone / certificate',
  resolve: 'resolve — apply remediation and close active outage drill',
  rollback: 'rollback — roll back faulty change to clear active outage drill',
  telemetry: 'telemetry — open Platform Telemetry (Terraform & runtime metrics)',
  mainframe: 'mainframe — open the ES-1840 Mainframe Outage Simulator',
  screensaver: 'screensaver — activate Soviet EVM 1989 CRT screensaver',
  terraform: 'terraform plan — preview IaC module & drift status',
  kubectl: 'kubectl get pods — inspect running workload pods',
  az: 'az account show — display Azure portfolio environment metadata',
  gh: 'gh repo list — list featured repositories loaded on this desk',
  neofetch: 'neofetch — print workstation & DevOps profile specs',
  clear: 'clear — clear terminal screen',
  exit: 'exit — close MacTerminal window',
}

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
  const projectFiles = Object.fromEntries(projects.map((project) => [`${project.slug}.disk`, { type: 'disk', slug: project.slug, body: `${project.title}\n${project.summary}\nStack: ${project.stack.join(', ')}` }]))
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

export function completeShellInput(input, { cwd = HOME, projects = [] } = {}) {
  const leading = input.trimStart()
  const parts = leading.split(/\s+/)
  if (parts.length <= 1 && !leading.endsWith(' ')) {
    const prefix = (parts[0] || '').toLowerCase()
    const matches = COMMAND_NAMES.filter((name) => name.startsWith(prefix))
    if (matches.length === 1) return { next: `${matches[0]} `, matches }
    return { next: input, matches }
  }

  const fs = buildFileSystem(projects)
  const rawArg = leading.endsWith(' ') ? '' : parts.at(-1)
  const slashIndex = rawArg.lastIndexOf('/')
  const dirPart = slashIndex >= 0 ? rawArg.slice(0, slashIndex + 1) : ''
  const namePrefix = slashIndex >= 0 ? rawArg.slice(slashIndex + 1) : rawArg
  const targetDir = getNode(fs, resolvePath(cwd, dirPart || '.'))
  if (!targetDir || targetDir.type !== 'dir') return { next: input, matches: [] }

  const candidates = Object.entries(targetDir.children)
    .map(([name, child]) => (child.type === 'dir' ? `${name}/` : name))
    .filter((entry) => entry.toLowerCase().startsWith(namePrefix.toLowerCase()))

  if (!candidates.length) return { next: input, matches: [] }
  if (candidates.length === 1) {
    const head = parts.slice(0, leading.endsWith(' ') ? undefined : -1).join(' ')
    const completed = `${dirPart}${candidates[0]}`
    return { next: `${head} ${completed}`, matches: candidates }
  }
  return { next: input, matches: candidates }
}

export function runShell(input, { cwd = HOME, projects = [], profile = {}, secrets, incident } = {}) {
  const fs = buildFileSystem(projects)
  const line = input.trim().replace(/\s+/g, ' ')
  const [command = '', ...args] = line.split(' ')
  const result = (lines, extra = {}) => ({ cwd, lines, ...extra })

  const activeScenarioId = incident?.scenarioId || INCIDENT_SCENARIOS[0].id
  if (incident?.active || ['resolve', 'rollback', 'mitigate', 'inspect', 'metrics', 'drain', 'failover', ...INCIDENT_LEARN_VERBS].includes(command.toLowerCase())) {
    const drillReply = runIncidentCommand(line, activeScenarioId)
    if (drillReply) {
      return result(
        drillReply.lines,
        drillReply.resolved ? { action: { type: 'resolveIncident' } } : {},
      )
    }
  }

  switch (command.toLowerCase()) {
    case '':
      return result([])
    case 'help':
      return result([
        'Commands: ls · cd · pwd · cat · open · ask · secrets · guestbook · mainframe · screensaver · clear',
        'DevOps:   terraform plan · kubectl get pods · drill [id] · inspect · drain · resolve · status',
        'Learn:    explain · runbook · postmortem  (after "drill", they teach the active incident)',
      ])
    case 'drill':
    case 'pager': {
      const requestedId = args[0] ? getIncidentScenario(args[0]).id : activeScenarioId
      const scenario = getIncidentScenario(requestedId)
      return result([
        scenario.title,
        `Service: ${scenario.service}`,
        scenario.symptom,
        `Hint:    ${scenario.hint}`,
        'Learn:   "explain" (why it happens) · "runbook" (steps) · "postmortem" (full review)',
      ], { action: { type: 'startIncident', id: scenario.id } })
    }
    case 'mainframe':
      return result(['Opening Mainframe Simulator ...'], { action: { type: 'openWindow', id: 'mainframe' } })
    case 'screensaver':
      return result(['Activating ЭВМ «СОЮЗ-1989» screensaver ...'], { action: { type: 'screensaver' } })
    case 'telemetry':
      return result(['Opening Platform Telemetry ...'], { action: { type: 'openWindow', id: 'telemetry' } })
    case 'ask': {
      const query = args.join(' ').replace(/^["']|["']$/g, '').trim()
      if (!query) return result(['usage: ask "<question>" (e.g., ask "Which repos use LangGraph?")'])
      const reply = answerPortfolioQuestion(query, projects)
      const matchLines = (reply.matches || []).map((item) => `  • ${item.title} (${item.category}) — ${item.summary}`)
      return result([reply.answer, ...(matchLines.length ? ['', ...matchLines] : [])])
    }
    case 'secrets': {
      const unlocked = new Set(Array.isArray(secrets) ? secrets : readUnlockedSecrets())
      return result([
        `Desk Secrets (${unlocked.size}/${DESK_SECRETS.length}):`,
        ...DESK_SECRETS.map((item) => `${unlocked.has(item.id) ? '[✓]' : '[ ]'} ${item.label} — ${item.hint}`),
      ])
    }
    case 'guestbook':
      return result(['Opening Guestbook ...'], { action: { type: 'openWindow', id: 'guestbook' } })
    case 'status':
      return result([
        'Platform: Azure Static Web Apps + Netlify Parity',
        `Catalog:  ${projects.length} featured disks · Guestbook & Contact live`,
      ])
    case 'man': {
      const target = (args[0] || '').toLowerCase()
      if (!target) return result(['usage: man <command>'])
      return result([MAN_PAGES[target] || `No manual entry for ${target}`])
    }
    case 'tree':
      return result([
        `${HOME}/`,
        '├── About.txt',
        `├── Career/ (${career.length} roles)`,
        `├── Projects/ (${projects.length} featured disks)`,
        `├── Credentials.txt (${credentials.length} verified)`,
        '└── Resume.pdf',
      ])
    case 'whoami':
      return result([`shubhankar — ${about.role}, ${about.location}`])
    case 'uname':
      return result(['System 7.5.3 (DevOps edition) · 68k · uptime: 8 years'])
    case 'neofetch':
      return result([
        `${about.name} @ shubhankar-desk`,
        '----------------------------------------',
        `Role:     ${about.role}`,
        `Location: ${about.location}`,
        'IaC:      Terraform (35% faster provisioning) · Ansible',
        'Cloud:    Azure · Kubernetes · GitHub Actions · GitLab CI',
        `Projects: ${projects.length} featured disks · ${credentials.length} certifications`,
      ])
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
      return result([profile.email || about.email, profile.linkedin || about.linkedin].filter(Boolean))
    case 'terraform':
      return result([
        'Refreshing state... portfolio-infra (Azure Static Web Apps + API)',
        `Plan: 0 to add, 0 to change, 0 to destroy. (${projects.length} featured repos indexed)`,
      ])
    case 'kubectl':
      return result([
        'NAME                              READY   STATUS    AGE',
        'portfolio-frontend-7d9c4b-x2p9k   1/1     Running   8y',
        'azure-swa-functions-6f4a8-m8q2n   1/1     Running   8y',
        'rag-eval-worker-5b7d2-k9r4t       1/1     Running   1y',
      ])
    case 'az':
      return result(['{ "name": "Azure Portfolio Prod", "region": "centralindia", "state": "Enabled" }'])
    case 'gh':
      return result(projects.slice(0, 10).map((item) => `${item.slug} [${item.category}]`).concat(projects.length > 10 ? [`...and ${projects.length - 10} more (type ls Projects)`] : []))
    case 'sudo':
      if (/^sudo rm -rf? ?\/?/.test(line) && line.includes('-rf')) return result(crashLines, { action: { type: 'secret', id: 'terminal' } })
      return result(['sudo: nice try. This incident will be reported to /dev/null.'])
    case 'rm':
      return result([line.includes('-rf') ? 'rm: refused.' : 'rm: permission denied. Nice try.'])
    default:
      return result([`command not found: ${command}. Try "help".`])
  }
}
