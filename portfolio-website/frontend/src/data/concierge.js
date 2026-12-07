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
    id: 'cloud-devops',
    label: 'Cloud, DevOps & MSFDE Labs',
    readmeGroup: 'CLOUD',
    tagline: 'Azure MSFDE · Terraform · Ansible · Kubernetes · Tracing',
    repoSlugs: [
      'msfde-uc004-healthcare-lab',
      'msfde-uc007-fs-lab',
      'TerraformRepoForNotes',
      'AnsibleForDevOpsRepoForNotes',
      'Kubernetes-DockerForDevOpsRepoForNotes',
      'GitlabForDevOpsRepoForNotes',
      'PowershellScriptingForDevOpsRepoForNotes',
      'ShellScriptingForDevOpsRepoForNotes',
      'PythonScriptingForDevOpsRepoForNotes',
      'DatadagLogTraceAgent',
    ],
  },
  {
    id: 'rag-mcp',
    label: 'RAG & MCP Systems',
    readmeGroup: 'RAG',
    tagline: 'production-rag-qa · FastMCP · Local Retrieval · Tool Dispatch',
    repoSlugs: [
      'production-rag-qa',
      'DiscoverAndUseLocalMCP',
      'ExposeThreeMCPPrimitives',
      'LLM-PoweredFileSystemAssistant',
      'LocalTop-KRetriever',
      'RetrievalAsAToolLoop',
      'SafeLocalToolDispatcher',
    ],
  },
  {
    id: 'langgraph-agents',
    label: 'LangGraph & Multi-Agent',
    readmeGroup: 'AGENTS',
    tagline: 'Bounded Graphs · State Memory · Supervisor & Review Crews',
    repoSlugs: [
      'BoundedGraphRunner-TraceExtractor',
      'BoundedParallelReviewRunner',
      'CompactLongConversationState',
      'ConditionalResearchGraph',
      'DynamicClaimsTriageSupervisor',
      'IsolatedThreadMemory',
      'SharedStateReleaseCrew',
      'SpecialistReviewer',
    ],
  },
  {
    id: 'python-platforms',
    label: 'Python, Django & FastAPI',
    readmeGroup: 'PLAT',
    tagline: 'DevTrack · SubLedger · CollabDocs · Full-Stack Services',
    repoSlugs: [
      'DevTrack',
      'AccountCare',
      'CollabDocs',
      'EventHub',
      'FlightPriceMonitorAlertSystem',
      'India-s-Journey',
      'LaunchCrew',
      'MeetGuard',
      'NovaNotebook',
      'SubLedger',
      'TeamBoard',
    ],
  },
  {
    id: 'dotnet-apis',
    label: '.NET Web API Track',
    readmeGroup: 'DOTNET',
    tagline: 'ASP.NET Core Clean Architecture · EF Core · OpenAPI',
    repoSlugs: [
      'WEB_API_L1',
      'WEB_API_L2',
      'WEB_API_L3',
    ],
  },
]

const FALLBACK_META = {
  'msfde-uc004-healthcare-lab': { category: 'Azure FDE', summary: 'Microsoft Certified FDE Healthcare cloud & clinical RAG lab.', stack: ['Azure', 'Terraform', 'RAG'] },
  'msfde-uc007-fs-lab': { category: 'Azure FDE', summary: 'Microsoft Certified FDE Financial Services zero-trust & AI lab.', stack: ['Azure', 'Zero-Trust', 'LangGraph'] },
  TerraformRepoForNotes: { category: 'DevOps', summary: '150-question Terraform & Azure IaC readiness labs.', stack: ['Terraform', 'HCL', 'Azure'] },
  AnsibleForDevOpsRepoForNotes: { category: 'DevOps', summary: '150-question Ansible automation & shared-role readiness bank.', stack: ['Ansible', 'YAML', 'Automation'] },
  'Kubernetes-DockerForDevOpsRepoForNotes': { category: 'DevOps', summary: '150-question Kubernetes & Docker production operations labs.', stack: ['Kubernetes', 'Docker', 'Helm'] },
  GitlabForDevOpsRepoForNotes: { category: 'DevOps', summary: '150-question GitLab CI/CD pipeline & DevSecOps labs.', stack: ['GitLab CI/CD', 'YAML', 'Pipelines'] },
  PowershellScriptingForDevOpsRepoForNotes: { category: 'DevOps', summary: '150-question PowerShell automation & cloud scripting labs.', stack: ['PowerShell', 'Azure', 'Automation'] },
  ShellScriptingForDevOpsRepoForNotes: { category: 'DevOps', summary: '150-question Bash & Linux SRE troubleshooting labs.', stack: ['Bash', 'Linux', 'SRE'] },
  PythonScriptingForDevOpsRepoForNotes: { category: 'DevOps', summary: '150-question Python DevOps automation & API scripting labs.', stack: ['Python', 'DevOps', 'CLI'] },
  DatadagLogTraceAgent: { category: 'DevOps', summary: 'Observability trace and log diagnostic workflow in TypeScript.', stack: ['TypeScript', 'Observability', 'Tracing'] },
}

export function buildArchitectureGraph(projects = []) {
  const bySlug = new Map()
  for (const project of projects) {
    if (project?.slug) bySlug.set(project.slug.toLowerCase(), project)
  }

  return ARCHITECTURE_PILLARS.map((pillar) => {
    const repos = pillar.repoSlugs.map((slug) => {
      const found = bySlug.get(slug.toLowerCase())
      if (found) return found
      const meta = FALLBACK_META[slug] || { category: pillar.label, summary: `${slug} reference implementation.`, stack: ['Production', 'README'] }
      return {
        title: slug,
        slug,
        category: meta.category,
        summary: meta.summary,
        stack: meta.stack,
        repo_url: `https://github.com/Shubhankart101/${slug}`,
      }
    })
    return { ...pillar, repos }
  })
}
