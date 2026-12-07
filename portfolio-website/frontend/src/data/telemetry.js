export const TERRAFORM_RESOURCES = [
  { type: 'azurerm_resource_group', name: 'portfolio', purpose: 'Resource group (rg-portfolio-desk · eastasia)' },
  { type: 'azurerm_static_web_app', name: 'portfolio', purpose: 'Global CDN + Managed Node 20 Functions (/api/*)' },
  { type: 'azurerm_storage_account', name: 'guestbook', purpose: 'Standard LRS TLS 1.2 Storage Account' },
  { type: 'azurerm_storage_table', name: 'guestbook', purpose: 'Durable Web & System 7 Guestbook Table + README Sync' },
]

export const PLATFORM_PIPELINES = [
  { id: 'swa', label: 'Azure SWA Deploy', file: 'deploy-azure-static-web-app.yml', summary: 'Vitest + Vite bundle + Functions sync -> Azure Edge' },
  { id: 'e2e', label: 'Playwright Smoke E2E', file: 'e2e-smoke.yml', summary: 'Headless Chromium + SwiftShader WebGL 3D desk, audio & Legacy view assertions' },
  { id: 'stats', label: 'Repo Stats & SVG Sync', file: 'update-repository-stats.yml', summary: 'Refreshes README tables, SVG insight cards & contributions.json' },
  { id: 'issueops', label: 'README IssueOps Bot', file: 'issueops-readme.yml', summary: 'Auto-updates Guestbook Wall, Poll tally & Concierge replies' },
]

export const DESK_REALISM_CAPABILITIES = {
  lightingModes: ['day', 'dusk', 'night'],
  weatherStates: ['clear', 'rain', 'storm', 'snow'],
  audioAssets: 7,
  mainframeScenarios: 6,
  screensaver: 'ЭВМ «СОЮЗ-1989» 3D Sputnik CRT',
}

export function getRuntimeSnapshot() {
  if (typeof window === 'undefined' || typeof performance === 'undefined') {
    return { navMs: null, domMs: null, viewport: 'ssr', webglRenderer: 'jsdom' }
  }
  const nav = performance.getEntriesByType?.('navigation')?.[0]
  const navMs = nav && nav.duration > 0 ? Math.round(nav.duration) : null
  const domMs = nav && nav.domContentLoadedEventEnd > 0 ? Math.round(nav.domContentLoadedEventEnd) : null
  const viewport = `${window.innerWidth}×${window.innerHeight}`
  let webglRenderer = '2D fallback'
  try {
    if (!/jsdom/i.test(window.navigator.userAgent)) {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (gl) webglRenderer = gl.getParameter(gl.RENDERER) || 'WebGL enabled'
    }
  } catch {
    webglRenderer = 'unavailable'
  }
  return { navMs, domMs, viewport, webglRenderer }
}
