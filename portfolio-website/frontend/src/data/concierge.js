import { about, career, certifications, runbooks } from './portfolioContent.js'

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'what', 'which', 'who', 'where',
  'when', 'how', 'do', 'does', 'did', 'has', 'have', 'me', 'my', 'show', 'tell',
  'find', 'list', 'with', 'for', 'and', 'or', 'in', 'on', 'to', 'of', 'about',
  'projects', 'project', 'work', 'built', 'shubhankar',
])

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.+#/-]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token))
}

export function answerPortfolioQuestion(question, projects = []) {
  const raw = String(question || '').trim()
  if (!raw) {
    return {
      answer: 'Ask about Terraform, Kubernetes, LangGraph/RAG, MCP, .NET/Django APIs, experience, or certifications.',
      matches: [],
    }
  }

  const lower = raw.toLowerCase()
  const terms = tokenize(raw)
  const scored = projects
    .map((project) => {
      const hay = `${project.title} ${project.category} ${project.summary} ${project.description} ${(project.stack || []).join(' ')}`.toLowerCase()
      const hits = terms.reduce((sum, term) => sum + (hay.includes(term) ? (project.title.toLowerCase().includes(term) ? 3 : 1) : 0), 0)
      return { project, hits }
    })
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map((entry) => entry.project)

  if (scored.length > 0) {
    return {
      answer: `Found ${scored.length} matching repository highlight(s): ${scored.map((p) => p.title).join(', ')}.`,
      matches: scored,
    }
  }

  if (/cert|azure|microsoft|copilot|gh-300|fde|forward deployed|terraform associate|mlops/.test(lower)) {
    const headlineCerts = certifications.slice(0, 3).map((c) => c.name).join('; ')
    return {
      answer: `17 verified credentials including ${headlineCerts}, plus GH-300 GitHub Copilot and Terraform Associate (003).`,
      matches: [],
    }
  }

  if (/experience|career|wipro|aapc|mindtree|education|years|role/.test(lower)) {
    return {
      answer: `${about.bio} Recent roles: ${career.slice(0, 3).map((c) => `${c.year} ${c.role} at ${c.org}`).join(' · ')}.`,
      matches: [],
    }
  }

  if (/runbook|drift|oom|timeout|incident/.test(lower)) {
    return {
      answer: `Available runbooks: ${runbooks.map((r) => `${r.label} (${r.cmd})`).join(' · ')}.`,
      matches: [],
    }
  }

  if (/contact|email|hire|linkedin|github/.test(lower)) {
    return {
      answer: `Reach Shubhankar at ${about.email}, LinkedIn (${about.linkedin}), or GitHub (${about.github}).`,
      matches: [],
    }
  }

  return {
    answer: `No exact match for "${raw}". Try Terraform, Kubernetes, LangGraph, MCP, .NET, experience, or certifications.`,
    matches: [],
  }
}

export const ARCHITECTURE_PILLARS = [
  {
    id: 'iac',
    label: 'Cloud & IaC',
    keywords: ['terraform', 'ansible', 'azure', 'powershell', 'bash', 'shell', 'iac', 'devops'],
    tagline: 'Azure · Terraform · Ansible · Shell',
  },
  {
    id: 'containers',
    label: 'Containers & CI/CD',
    keywords: ['kubernetes', 'docker', 'helm', 'gitlab', 'github actions', 'pipelines', 'devops'],
    tagline: 'Kubernetes · Docker · GitLab CI · Actions',
  },
  {
    id: 'genai',
    label: 'Agentic AI & RAG',
    keywords: ['langgraph', 'langchain', 'rag', 'llm', 'agent', 'ai'],
    tagline: 'LangGraph · RAG · Eval Gates · State Memory',
  },
  {
    id: 'mcp',
    label: 'MCP & Local Tools',
    keywords: ['mcp', 'fastmcp', 'stdio', 'tool', 'observability', 'tracing'],
    tagline: 'FastMCP · Stdio · Tool Dispatch · Tracing',
  },
  {
    id: 'apis',
    label: 'Backend APIs',
    keywords: ['.net', 'asp.net', 'django', 'fastapi', 'rest api', 'billing', 'ef core'],
    tagline: '.NET 8/9 · Django REST · FastAPI · Clean Arch',
  },
]

export function buildArchitectureGraph(projects = []) {
  return ARCHITECTURE_PILLARS.map((pillar) => {
    const repos = projects.filter((project) => {
      const hay = `${project.title} ${project.category} ${project.summary} ${(project.stack || []).join(' ')}`.toLowerCase()
      return pillar.keywords.some((kw) => hay.includes(kw))
    })
    return { ...pillar, repos }
  })
}
