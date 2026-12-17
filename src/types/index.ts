export type HealthStatus = 'Healthy' | 'Watch' | 'At Risk' | 'Broken' | 'Critical'
export type LifecycleStatus = 'Active' | 'Proposed' | 'Under Review' | 'Superseded' | 'Reversed'
export type FindingStatus = 'New' | 'Acknowledged' | 'Snoozed' | 'Resolved'
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
export type TripwireStatus = 'Monitoring' | 'Fired' | 'Paused' | 'Resolved'

export interface Assumption {
  id: string
  statement: string
  confidence: 'High' | 'Medium' | 'Low'
  status: 'Valid' | 'Invalidated' | 'Unverified'
  description?: string
}

export interface Tripwire {
  id: string
  name: string
  description: string
  decisionId: string
  decisionTitle: string
  assumption?: string
  conditionType: string
  conditionSummary: string
  deadline?: string
  evaluationMethod?: 'Scheduled' | 'Event-driven'
  dataSource: 'Jira' | 'Confluence' | 'GitHub' | 'Manual'
  /** Whether connected sources can evaluate this tripwire, or it needs
   *  metrics from systems TRIPWIRE cannot access. Derived from dataSource
   *  when absent (Manual → External). */
  evaluationScope?: 'Connected' | 'External'
  /** For External tripwires: which metrics must be monitored and why. */
  externalMetrics?: string
  lastChecked: string
  lastResult: string
  status: TripwireStatus
}

export interface EvidenceLink {
  type: 'jira' | 'confluence' | 'commit' | 'finding'
  label: string
  detail: string
}

export interface Decision {
  id: string
  title: string
  reference: string
  owner: string
  ownerRole: string
  lifecycle: LifecycleStatus
  health: HealthStatus
  healthScore: number
  createdAt: string
  lastReviewed: string
  nextReview: string
  whatDecided: string
  whyDecided: string
  alternatives: string[]
  rejected: { option: string; reason: string }[]
  assumptions: Assumption[]
  tripwires: Tripwire[]
  evidence: EvidenceLink[]
  findings: Finding[]
  history: HistoryEntry[]
  project: string
}

export interface Finding {
  id: string
  title: string
  description: string
  decisionId: string
  decisionTitle: string
  severity: Severity
  status: FindingStatus
  detectedAt: string
  whatHappened: string
  whyItMatters: string
  evidence: EvidenceLink[]
  detectionMethod: string
  recommendation: string
  aiExplanation?: string
}

export interface HistoryEntry {
  date: string
  type: 'health' | 'review' | 'update' | 'finding' | 'discovery'
  label: string
  detail: string
}

export interface ActivityEvent {
  id: string
  type: 'tripwire' | 'finding' | 'decision' | 'discovery'
  title: string
  description: string
  timestamp: string
  href?: string
}

export interface DiscoveryEvidence {
  sourceId: string
  sourceKey: string
  commentId: string
  quote: string
}

export interface DiscoveryCandidate {
  id: string
  statement: string
  source: string
  sourceType: 'jira' | 'confluence'
  rationale: string
  owner: string
  confidence: 'High' | 'Medium' | 'Low'
  suggestedAssumptions: string[]
  evidence: DiscoveryEvidence[]
  status: 'Pending' | 'Confirmed' | 'Dismissed'
  decisionId?: string
}

export interface DebtItem {
  id: string
  decisionTitle: string
  decisionReference: string
  category: 'overdue-review' | 'no-owner' | 'invalidated-assumption' | 'unresolved-finding' | 'unmonitored'
  detail: string
  severity: Severity
  ageDays: number
}

export interface MetricCardData {
  key: string
  label: string
  value: number
  supporting: string
  icon: 'scale' | 'alert' | 'zap' | 'scan'
  href: string
}

export interface DashboardOverview {
  metrics: MetricCardData[]
  healthBreakdown: { status: HealthStatus; count: number }[]
  healthTotal: number
  activity: ActivityEvent[]
  criticalDecisions: Decision[]
  workspaceHealth: number
  workspaceHealthLabel: string
  decisions: Decision[]
  tripwires: Tripwire[]
  findings: Finding[]
  discovery: DiscoveryCandidate[]
  debt: DebtItem[]
  debtTrend: { label: string; value: number }[]
}
