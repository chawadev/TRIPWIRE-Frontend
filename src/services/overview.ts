import type {
  ActivityEvent, DashboardOverview, Decision, DebtItem, DiscoveryCandidate,
  Finding, HealthStatus, Tripwire,
} from '../types'

/**
 * buildOverview derives the dashboard payload from the tenant's real
 * decisions, tripwires, findings and discovery candidates. Nothing here is
 * sampled or invented — every number traces back to stored data.
 */

const ATTENTION: HealthStatus[] = ['At Risk', 'Broken', 'Critical']

function daysBetween(fromISO: string, to: Date): number {
  const t = Date.parse(fromISO.length === 10 ? `${fromISO}T00:00:00Z` : fromISO)
  if (Number.isNaN(t)) return 0
  return Math.max(0, Math.floor((to.getTime() - t) / 86_400_000))
}

function daysOverdue(dateISO: string, today: Date): number {
  const t = Date.parse(`${dateISO}T00:00:00Z`)
  if (Number.isNaN(t)) return 0
  return Math.max(0, Math.floor((today.getTime() - t) / 86_400_000))
}

function projectKeyOf(d: Decision): string {
  const p = (d.project ?? '').trim()
  if (p && p !== 'General') return p
  const m = (d.reference ?? '').match(/^([A-Za-z]+)-\d+/)
  return m ? m[1].toUpperCase() : ''
}

export function decisionMatchesProject(d: Decision, project: string | null): boolean {
  if (!project) return true
  const key = project.toUpperCase()
  if (projectKeyOf(d).toUpperCase() === key) return true
  const prefix = `${key}-`
  return d.evidence?.some(e => e.label?.toUpperCase().startsWith(prefix)) ?? false
}

export function tripwireMatchesProject(t: Tripwire, decisions: Decision[], project: string | null): boolean {
  if (!project) return true
  const parent = decisions.find(d => d.id === t.decisionId)
  return parent ? decisionMatchesProject(parent, project) : false
}

export function findingMatchesProject(f: Finding, decisions: Decision[], project: string | null): boolean {
  if (!project) return true
  const parent = decisions.find(d => d.id === f.decisionId || d.reference === f.decisionTitle)
  return parent ? decisionMatchesProject(parent, project) : false
}

export function candidateMatchesProject(c: DiscoveryCandidate, project: string | null): boolean {
  if (!project) return true
  const key = project.toUpperCase()
  const prefix = `${key}-`
  return (c.evidence ?? []).some(e => e.sourceKey?.toUpperCase().startsWith(prefix))
}

function buildActivity(decisions: Decision[], findings: Finding[], discovery: DiscoveryCandidate[]): ActivityEvent[] {
  const events: ActivityEvent[] = []
  for (const d of decisions) {
    for (const h of d.history ?? []) {
      const type: ActivityEvent['type'] =
        h.type === 'finding' ? 'finding' : h.type === 'discovery' ? 'discovery' : 'decision'
      events.push({
        id: `${d.id}-${h.date}-${h.label}`,
        type,
        title: h.label,
        description: `${d.title} — ${h.detail}`,
        timestamp: h.date,
        href: `/decisions/${d.id}`,
      })
    }
  }
  for (const f of findings) {
    events.push({
      id: `f-${f.id}`,
      type: 'finding',
      title: f.title,
      description: f.decisionTitle,
      timestamp: f.detectedAt.slice(0, 10),
      href: `/findings/${f.id}`,
    })
  }
  for (const c of discovery.filter(x => x.status === 'Pending')) {
    events.push({
      id: `dc-${c.id}`,
      type: 'discovery',
      title: 'Discovery candidate awaiting review',
      description: c.statement.slice(0, 120),
      timestamp: '',
      href: '/discovery',
    })
  }
  return events
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 8)
}

function buildDebt(decisions: Decision[], findings: Finding[], today: Date): DebtItem[] {
  const items: DebtItem[] = []
  const unresolved = new Set(findings.filter(f => f.status !== 'Resolved').map(f => f.decisionId))

  for (const d of decisions) {
    const base = { decisionTitle: d.title, decisionReference: d.reference }
    const age = daysBetween(d.lastReviewed || d.createdAt, today)

    if ((d.lifecycle === 'Active' || d.lifecycle === 'Under Review') && d.nextReview && d.nextReview < today.toISOString().slice(0, 10)) {
      items.push({
        ...base, id: `debt-${d.id}-review`, category: 'overdue-review',
        detail: `Review was due ${d.nextReview}; last reviewed ${d.lastReviewed || 'never'}.`,
        severity: 'High', ageDays: daysOverdue(d.nextReview, today),
      })
    }
    if (!d.owner?.trim()) {
      items.push({
        ...base, id: `debt-${d.id}-owner`, category: 'no-owner',
        detail: 'Decision has no assigned owner.', severity: 'High', ageDays: age,
      })
    }
    if (d.assumptions?.some(a => a.status === 'Invalidated')) {
      items.push({
        ...base, id: `debt-${d.id}-assumption`, category: 'invalidated-assumption',
        detail: `${d.assumptions.filter(a => a.status === 'Invalidated').length} assumption(s) invalidated by evidence.`,
        severity: 'High', ageDays: age,
      })
    }
    if (unresolved.has(d.id)) {
      items.push({
        ...base, id: `debt-${d.id}-finding`, category: 'unresolved-finding',
        detail: 'Has findings that are not yet resolved.', severity: 'Medium', ageDays: age,
      })
    }
    if (d.lifecycle === 'Active' && (d.tripwires ?? []).length === 0) {
      items.push({
        ...base, id: `debt-${d.id}-unmonitored`, category: 'unmonitored',
        detail: 'Active decision with no tripwires monitoring its assumptions.', severity: 'Medium', ageDays: age,
      })
    }
  }
  return items.sort((a, b) => b.ageDays - a.ageDays)
}

export function buildOverview(
  decisions: Decision[],
  tripwires: Tripwire[],
  findings: Finding[],
  discovery: DiscoveryCandidate[],
): DashboardOverview {
  const today = new Date()
  const atRisk = decisions.filter(d => ATTENTION.includes(d.health))
  const scores = decisions.map(d => d.healthScore).filter(n => Number.isFinite(n))
  const workspaceHealth = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0

  const breakdown = (['Healthy', 'Watch', 'At Risk', 'Broken', 'Critical'] as HealthStatus[])
    .map(status => ({ status, count: decisions.filter(d => d.health === status).length }))
    .filter(b => b.count > 0)

  const critical = [...atRisk].sort((a, b) => a.healthScore - b.healthScore).slice(0, 5)
  const debt = buildDebt(decisions, findings, today)

  // Debt-by-category replaces a fabricated trend — we have no historical
  // snapshots, so the honest view is the current composition.
  const categories = ['overdue-review', 'no-owner', 'invalidated-assumption', 'unresolved-finding', 'unmonitored'] as const
  const labels: Record<(typeof categories)[number], string> = {
    'overdue-review': 'Overdue reviews',
    'no-owner': 'No owner',
    'invalidated-assumption': 'Invalidated assumptions',
    'unresolved-finding': 'Unresolved findings',
    unmonitored: 'Unmonitored',
  }
  const debtTrend = categories
    .map(c => ({ label: labels[c], value: debt.filter(d => d.category === c).length }))
    .filter(d => d.value > 0)

  return {
    metrics: [
      { key: 'total', label: 'Total Decisions', value: decisions.length, supporting: 'Registered decisions', icon: 'scale', href: '/decisions' },
      { key: 'risk', label: 'Needs Attention', value: atRisk.length, supporting: 'At Risk, Broken or Critical', icon: 'alert', href: '/decisions' },
      { key: 'tripwires', label: 'Active Tripwires', value: tripwires.filter(t => t.status === 'Monitoring').length, supporting: 'Currently monitoring', icon: 'zap', href: '/tripwires' },
      { key: 'findings', label: 'Open Findings', value: findings.filter(f => f.status === 'New' || f.status === 'Acknowledged').length, supporting: 'Awaiting review', icon: 'scan', href: '/findings' },
    ],
    healthBreakdown: breakdown,
    healthTotal: decisions.length,
    activity: buildActivity(decisions, findings, discovery),
    criticalDecisions: critical,
    workspaceHealth,
    workspaceHealthLabel: workspaceHealth >= 80 ? 'Healthy' : workspaceHealth >= 50 ? 'Needs attention' : 'At risk',
    decisions,
    tripwires,
    findings,
    discovery,
    debt,
    debtTrend,
  }
}
