export const ROLE_SPOTLIGHTS = {
  fde: {
    id: 'fde',
    label: 'Forward Deployment Engineer',
    headline: 'Tailored Spotlight: Forward Deployment Engineering',
    pitch: 'Wipro pioneer Microsoft Certified FDE · 17 credentials · Healthcare & FS Azure reference labs, L3 incident ownership, Agentic RAG evals & MCP delivery.',
    searchQuery: 'RAG',
    archPillar: 'langgraph-agents',
  },
  devops: {
    id: 'devops',
    label: 'Azure DevOps & Platform Lead',
    headline: 'Tailored Spotlight: Azure DevOps & Platform Engineering',
    pitch: 'Terraform modular IaC (35% faster provisioning), GenAI Ansible automation (60% less scripting), shared roles & zero-downtime CI/CD.',
    searchQuery: 'DevTrack',
    archPillar: 'cloud-devops',
  },
  ai: {
    id: 'ai',
    label: 'Agentic AI & MCP Builder',
    headline: 'Tailored Spotlight: Agentic AI, LangGraph & MCP Systems',
    pitch: 'Bounded state graphs, isolated thread memory, local FastMCP tool dispatchers & automated retrieval evals.',
    searchQuery: 'MCP',
    archPillar: 'rag-mcp',
  },
}

export const DESK_ATMOSPHERE_PRESETS = [
  {
    id: 'day-clear',
    title: 'Daytime Bustling Office',
    shortLabel: 'Clear Day',
    time: 'day',
    weather: 'clear',
    app: null,
    query: '/?time=day&weather=clear',
    occupancy: 'Full Floor · Animated 3D Coworkers',
    audio: '80s Office CC0 Loop · Typing, Fan & Printer',
    mainframe: 'ES-1840 Nominal · 6 Live Drills Ready',
    lighting: 'Crisp Daylight Skyline · Fluorescent Glow',
  },
  {
    id: 'night-storm',
    title: 'Monsoon Night Shift',
    shortLabel: 'Night Storm',
    time: 'night',
    weather: 'storm',
    app: null,
    query: '/?time=night&weather=storm',
    occupancy: 'Night Shift · On-Call Desk Lamp',
    audio: 'Adaptive Rain + Storm Rumble (CC0)',
    mainframe: 'ES-1840 Tape Spin · Watchdog Armed',
    lighting: 'Dark Cubicle · Lightning & Monitor Glow',
  },
  {
    id: 'dusk-rain',
    title: 'Rainy Evening Dusk',
    shortLabel: 'Dusk Rain',
    time: 'dusk',
    weather: 'rain',
    app: null,
    query: '/?time=dusk&weather=rain',
    occupancy: 'Shift Handoff · Evening Wrap-Up',
    audio: 'Recorded Rain Loop + Mainframe Hum',
    mainframe: 'ES-1840 Standby · Drift Audit Clean',
    lighting: 'Crimson Dusk Skyline · Warm Desk Lamp',
  },
  {
    id: 'night-snow-mainframe',
    title: 'Winter CRT Alert',
    shortLabel: 'Night Snow + Outage Drill',
    time: 'night',
    weather: 'snow',
    app: 'mainframe',
    query: '/?time=night&weather=snow&app=mainframe',
    occupancy: 'SEV-1 Bridge · Solo SRE Escalation',
    audio: 'Mainframe Cooling + Keyboard Clatter',
    mainframe: 'ES-1840 ACTIVE OUTAGE · Console Booted',
    lighting: 'Midnight Snowfall · Soviet CRT & Alert LEDs',
  },
]

export function parsePortfolioDeepLink(search = '') {
  const params = new URLSearchParams(search || '')
  const roleKey = (params.get('role') || params.get('focus') || '').trim().toLowerCase()
  const spotlight = ROLE_SPOTLIGHTS[roleKey] || null
  const app = (params.get('app') || '').trim().toLowerCase() || null
  const project = (params.get('project') || '').trim() || null
  const time = (params.get('time') || '').trim().toLowerCase() || null
  const weather = (params.get('weather') || '').trim().toLowerCase() || null
  const classic = params.has('classic')
  return { spotlight, app, project, time, weather, classic }
}
