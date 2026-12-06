export const DESK_SECRETS = [
  { id: 'lamp', label: 'Night Shift', hint: 'Toggle the desk lamp off and on' },
  { id: 'coffee', label: 'Caffeine Fix', hint: 'Sip /dev/coffee on the desk' },
  { id: 'terminal', label: 'Brave Sysadmin', hint: 'Run sudo rm -rf / in MacTerminal' },
  { id: 'arcade', label: 'CRT Operator', hint: 'Play a game on the CRT TV' },
  { id: 'shelf', label: 'Zero Gravity', hint: 'Poke a toy on the office shelf' },
]

const STORAGE_KEY = 'shubhankar-desk-secrets-v1'

export function readUnlockedSecrets() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return []
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((id) => DESK_SECRETS.some((s) => s.id === id)) : []
  } catch {
    return []
  }
}

export function unlockSecret(id) {
  if (!DESK_SECRETS.some((item) => item.id === id)) return readUnlockedSecrets()
  const current = readUnlockedSecrets()
  if (current.includes(id)) return current
  const next = [...current, id]
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // Ignore storage restriction
  }
  return next
}

export function hasAllSecrets(unlocked = []) {
  return DESK_SECRETS.every((item) => unlocked.includes(item.id))
}

export const GOLDEN_DISK_PROJECT = {
  title: 'MinistryOfDevOpsGold',
  slug: 'MinistryOfDevOpsGold',
  category: 'Easter Egg',
  summary: 'Unlocked golden release disk — 5/5 interactive desk secrets discovered.',
  description: 'You toggled the late-night lamp, sipped /dev/coffee, poked the shelf toys, tested the CRT arcade, and survived sudo rm -rf /. Production stayed online.',
  stack: ['Zero-Downtime', 'Chaos Tested', 'Easter Egg'],
  repo_url: 'https://github.com/Shubhankart101/Shubhankart101',
  demo_url: '',
}

export function getSkyPalette(input = new Date().getHours()) {
  const hour = input instanceof Date ? input.getHours() : Number(input)
  if (hour >= 6 && hour < 10) {
    return { period: 'morning', skyTop: '#31547c', skyBottom: '#e7a977', windowLit: '#ffefc2', windowDark: '#475c78', ambientTint: '#fff2e2' }
  }
  if (hour >= 10 && hour < 17) {
    return { period: 'day', skyTop: '#3c78b4', skyBottom: '#8fc2e6', windowLit: '#e6f5ff', windowDark: '#4e7396', ambientTint: '#f4f8ff' }
  }
  if (hour >= 17 && hour < 20) {
    return { period: 'dusk', skyTop: '#1c2440', skyBottom: '#9b4f4a', windowLit: '#ffd87a', windowDark: '#1b1d28', ambientTint: '#ffe3cc' }
  }
  return { period: 'night', skyTop: '#080c18', skyBottom: '#1c2440', windowLit: '#ffd87a', windowDark: '#131622', ambientTint: '#dbe7ff' }
}
