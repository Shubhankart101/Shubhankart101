const CLEAN_MODE_KEY = 'legacy-clean-mode'
export const FEATURED_PROJECT_LIMIT = 9

export function readCleanMode() {
  try { return window.localStorage?.getItem(CLEAN_MODE_KEY) === 'true' } catch { return false }
}

export function writeCleanMode(enabled) {
  try { window.localStorage?.setItem(CLEAN_MODE_KEY, String(Boolean(enabled))) } catch { /* storage may be blocked */ }
}

export function getVisibleProjects(projects, showAll) {
  return showAll ? projects : projects.slice(0, FEATURED_PROJECT_LIMIT)
}
