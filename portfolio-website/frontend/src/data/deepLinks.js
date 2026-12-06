export const ROLE_SPOTLIGHTS = {
  fde: {
    id: 'fde',
    label: 'Forward Deployment Engineer',
    headline: 'Tailored Spotlight: Forward Deployment Engineering',
    pitch: 'Customer-facing Azure architecture, Level 3 incident ownership, Agentic RAG evaluation & MCP production delivery.',
    searchQuery: 'RAG',
    archPillar: 'genai',
  },
  devops: {
    id: 'devops',
    label: 'Azure DevOps & Platform Lead',
    headline: 'Tailored Spotlight: Azure DevOps & Platform Engineering',
    pitch: 'Terraform modular IaC (35% faster provisioning), Ansible automation (60% less manual effort) & zero-downtime CI/CD.',
    searchQuery: 'DevTrack',
    archPillar: 'iac',
  },
  ai: {
    id: 'ai',
    label: 'Agentic AI & MCP Builder',
    headline: 'Tailored Spotlight: Agentic AI, LangGraph & MCP Systems',
    pitch: 'Bounded state graphs, isolated thread memory, local FastMCP tool dispatchers & automated retrieval evals.',
    searchQuery: 'MCP',
    archPillar: 'mcp',
  },
}

export function parsePortfolioDeepLink(search = '') {
  const params = new URLSearchParams(search || '')
  const roleKey = (params.get('role') || params.get('focus') || '').trim().toLowerCase()
  const spotlight = ROLE_SPOTLIGHTS[roleKey] || null
  const app = (params.get('app') || '').trim().toLowerCase() || null
  const project = (params.get('project') || '').trim() || null
  const classic = params.has('classic')
  return { spotlight, app, project, classic }
}
