import type { AccessModule, ModuleId, Right, Role, RoleId, Shortcut, Tour } from '../types'

export const nth = <T,>(arr: readonly T[], i: number): T => {
  const v = arr[i % arr.length]
  if (v === undefined) throw new Error('nth on empty array')
  return v
}

export const US_STATES = ['CA', 'TX', 'FL', 'NY', 'PA', 'IL', 'OH', 'GA', 'NC', 'MI', 'NJ', 'VA', 'WA', 'AZ', 'MA', 'TN', 'IN', 'MO', 'MD', 'WI'] as const

export const modules: AccessModule[] = [
  { id: 'mod-leads', name: 'Leads' },
  { id: 'mod-campaigns', name: 'Campaigns' },
  { id: 'mod-buyers', name: 'Buyers' },
  { id: 'mod-publishers', name: 'Publishers' },
  { id: 'mod-reports', name: 'Reports' },
  { id: 'mod-lead-reports', name: 'Lead reports' },
  { id: 'mod-ping-trees', name: 'Ping trees' },
  { id: 'mod-labels', name: 'Labels and tags' },
  { id: 'mod-integrations', name: 'Integrations' },
  { id: 'mod-access-admin', name: 'Access admin' },
  { id: 'mod-security-log', name: 'Security log' },
  { id: 'mod-redirect-log', name: 'Redirect log' },
]

const all = (r: Right[]): Record<ModuleId, Right[]> =>
  Object.fromEntries(modules.map((m) => [m.id, [...r]])) as Record<ModuleId, Right[]>

function rights(base: Right[], overrides: Partial<Record<ModuleId, Right[]>>): Record<ModuleId, Right[]> {
  return { ...all(base), ...overrides }
}

export const roles: Role[] = [
  { id: 'role-admin' as RoleId, name: 'Admin', rights: all(['view', 'edit', 'export', 'admin']) },
  {
    id: 'role-ops' as RoleId,
    name: 'Ops manager',
    rights: rights(['view', 'edit', 'export'], { 'mod-access-admin': [], 'mod-security-log': ['view'], 'mod-integrations': ['view'] }),
  },
  {
    id: 'role-analyst' as RoleId,
    name: 'Analyst',
    rights: rights(['view', 'export'], { 'mod-access-admin': [], 'mod-security-log': [], 'mod-integrations': [], 'mod-labels': ['view'] }),
  },
  {
    id: 'role-support' as RoleId,
    name: 'Support',
    rights: rights([], { 'mod-leads': ['view'], 'mod-lead-reports': ['view'], 'mod-buyers': ['view'], 'mod-publishers': ['view'] }),
  },
]

export const tours: Tour[] = [
  { id: 'tour-first-lead', name: 'First lead', summary: 'Follow a lead from receipt to sale.' },
  { id: 'tour-dashboard', name: 'Reading the dashboard', summary: 'What each figure means and where it links.' },
  { id: 'tour-cap', name: 'Setting a cap', summary: 'Limit a campaign by leads or revenue.' },
  { id: 'tour-mass-pause', name: 'Mass pause', summary: 'Stop traffic to many targets at once.' },
]

export const shortcuts: Shortcut[] = [
  { keys: '?', description: 'Show keyboard shortcuts' },
  { keys: 'Ctrl/Cmd + K', description: 'Open the command palette' },
  { keys: '/', description: 'Focus lead search' },
  { keys: 'g d', description: 'Go to Dashboard' },
  { keys: 'g l', description: 'Go to Leads' },
  { keys: 'g b', description: 'Go to Buyers' },
  { keys: 'Esc', description: 'Close dialog or menu' },
]
