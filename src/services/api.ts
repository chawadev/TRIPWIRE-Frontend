import type {
  DashboardOverview,
  Decision,
  Finding,
  Tripwire,
  DiscoveryCandidate,
} from '../types'
import { mockDashboard } from '../data/mockDashboard'
import { apiUrl } from './backend'

/**
 * API service layer.
 *
 * All backend communication goes through this module so the UI stays
 * independent of the hosting environment (Forge Custom UI, dev server, etc).
 * The Go backend will expose the endpoints documented below; until then we
 * resolve the local mock dataset with simulated latency.
 *
 * Intended contracts:
 *   GET  /api/v1/dashboard/overview
 *   GET  /api/v1/decisions
 *   GET  /api/v1/decisions/:id
 *   POST /api/v1/decisions
 *   GET  /api/v1/tripwires
 *   POST /api/v1/tripwires
 *   GET  /api/v1/findings
 *   GET  /api/v1/discovery
 *   GET  /api/v1/decision-debt
 */

const LATENCY_MS = 220

function delay<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), ms))
}

export interface NewDecisionPayload {
  title: string
  whatDecided: string
  rationale: string
  owner: string
  lifecycle: Decision['lifecycle']
  reviewDate: string
  jiraRefs: string[]
  confluenceRefs: string[]
  assumptions: { statement: string; confidence: 'High' | 'Medium' | 'Low'; description?: string }[]
}

export interface NewTripwirePayload {
  decisionId: string
  name: string
  description: string
  conditionType: string
  conditionSummary: string
  dataSource: Tripwire['dataSource']
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export interface SyncResult {
  issuesScanned: number
  issuesSkipped: number
  commentsScanned: number
  candidatesFound: number
  candidatesSaved: number
  candidatesUpdated: number
  duplicates: number
  rejected: number
}

async function fetchJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? `Request failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

export interface DecisionEditPayload {
  title?: string
  whatDecided?: string
  rationale?: string
  owner?: string
  ownerRole?: string
  lifecycle?: Decision['lifecycle']
  nextReview?: string
  project?: string
  alternatives?: string[]
  assumptions?: { id?: string; statement: string; confidence?: 'High' | 'Medium' | 'Low'; description?: string }[]
}

export interface DiscoveryEditPayload {
  statement?: string
  rationale?: string
  owner?: string
  confidence?: DiscoveryCandidate['confidence']
  suggestedAssumptions?: string[]
}

export const api = {
  /** Triggers the Jira → Gemini discovery sync pipeline on the Go backend. */
  async syncJira(): Promise<SyncResult> {
    return fetchJSON<SyncResult>('/api/v1/integrations/jira/sync', { method: 'POST', body: '{}' })
  },
  async getOverview(): Promise<DashboardOverview> {
    return delay(clone(mockDashboard), 320)
  },

  async getDecisions(): Promise<Decision[]> {
    try {
      return await fetchJSON<Decision[]>('/api/v1/decisions')
    } catch {
      return delay(clone(mockDashboard.decisions))
    }
  },

  async getDecision(id: string): Promise<Decision | undefined> {
    try {
      return await fetchJSON<Decision>(`/api/v1/decisions/${encodeURIComponent(id)}`)
    } catch {
      const d = mockDashboard.decisions.find(x => x.id === id || x.reference === id)
      return delay(d ? clone(d) : undefined, 180)
    }
  },

  async createDecision(payload: NewDecisionPayload): Promise<Decision> {
    try {
      return await fetchJSON<Decision>('/api/v1/decisions', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      // fall through to mock when the backend is unreachable
    }
    const decision: Decision = {
      id: `d-${Date.now()}`,
      title: payload.title,
      reference: payload.jiraRefs[0] ?? `DEC-${mockDashboard.decisions.length + 1}`,
      owner: payload.owner,
      ownerRole: 'Engineering Lead',
      lifecycle: payload.lifecycle,
      health: 'Healthy',
      healthScore: 100,
      createdAt: new Date().toISOString().slice(0, 10),
      lastReviewed: new Date().toISOString().slice(0, 10),
      nextReview: payload.reviewDate,
      project: 'General',
      whatDecided: payload.whatDecided,
      whyDecided: payload.rationale,
      alternatives: [],
      rejected: [],
      assumptions: payload.assumptions.map((a, i) => ({
        id: `a-new-${i}`,
        statement: a.statement,
        confidence: a.confidence,
        status: 'Unverified' as const,
        description: a.description,
      })),
      tripwires: [],
      evidence: payload.jiraRefs.map(r => ({ type: 'jira' as const, label: r, detail: 'Linked Jira issue' })),
      findings: [],
      history: [{ date: new Date().toISOString().slice(0, 10), type: 'discovery' as const, label: 'Decision registered', detail: 'Registered via TRIPWIRE' }],
    }
    mockDashboard.decisions.push(decision)
    mockDashboard.metrics[0].value += 1
    mockDashboard.healthBreakdown[0].count += 1
    mockDashboard.healthTotal += 1
    return delay(clone(decision), 480)
  },

  /** Partial update of an existing decision (PATCH /api/v1/decisions/:id). */
  async updateDecision(id: string, payload: DecisionEditPayload): Promise<Decision> {
    try {
      return await fetchJSON<Decision>(`/api/v1/decisions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
    } catch {
      // backend unreachable — patch the mock so the UI still reflects edits
      const d = mockDashboard.decisions.find(x => x.id === id || x.reference === id)
      if (d) {
        Object.assign(d, {
          ...(payload.title !== undefined && { title: payload.title }),
          ...(payload.whatDecided !== undefined && { whatDecided: payload.whatDecided }),
          ...(payload.rationale !== undefined && { whyDecided: payload.rationale }),
          ...(payload.owner !== undefined && { owner: payload.owner }),
          ...(payload.lifecycle !== undefined && { lifecycle: payload.lifecycle }),
          ...(payload.nextReview !== undefined && { nextReview: payload.nextReview }),
          ...(payload.project !== undefined && { project: payload.project }),
          ...(payload.assumptions !== undefined && {
            assumptions: payload.assumptions.map((a, i) => ({
              id: a.id ?? `a-edit-${i}`, statement: a.statement,
              confidence: a.confidence ?? 'Medium', status: 'Unverified' as const, description: a.description,
            })),
          }),
        })
        d.history = [...d.history, { date: new Date().toISOString().slice(0, 10), type: 'update' as const, label: 'Decision updated', detail: 'Edited via TRIPWIRE' }]
        return clone(d)
      }
      throw new Error('decision not found')
    }
  },

  async getTripwires(): Promise<Tripwire[]> {
    // Tripwires are embedded on decision docs; GET /tripwires flattens them.
    try {
      return await fetchJSON<Tripwire[]>('/api/v1/tripwires')
    } catch {
      return delay(clone(mockDashboard.tripwires))
    }
  },

  /**
   * Asks Gemini to derive tripwires from a decision's assumptions
   * (POST /api/v1/tripwires/generate). Idempotent server-side: returns the
   * existing tripwires if the decision already has them. No mock fallback —
   * generation requires the live backend.
   */
  async generateTripwires(decisionId: string): Promise<Tripwire[]> {
    const res = await fetchJSON<{ tripwires: Tripwire[] }>('/api/v1/tripwires/generate', {
      method: 'POST',
      body: JSON.stringify({ decisionId }),
    })
    return res.tripwires
  },

  async createTripwire(payload: NewTripwirePayload): Promise<Tripwire> {
    const parent = mockDashboard.decisions.find(d => d.id === payload.decisionId)
    const tw: Tripwire = {
      id: `tw-${Date.now()}`,
      name: payload.name,
      description: payload.description,
      decisionId: payload.decisionId,
      decisionTitle: parent?.title ?? '',
      conditionType: payload.conditionType,
      conditionSummary: payload.conditionSummary,
      dataSource: payload.dataSource,
      lastChecked: 'just now',
      lastResult: 'Awaiting first check',
      status: 'Monitoring',
    }
    mockDashboard.tripwires.push(tw)
    return delay(clone(tw), 480)
  },

  async getFindings(): Promise<Finding[]> {
    return delay(clone(mockDashboard.findings))
  },

  async updateFindingStatus(id: string, status: Finding['status']): Promise<Finding | undefined> {
    const f = mockDashboard.findings.find(x => x.id === id)
    if (f) f.status = status
    return delay(f ? clone(f) : undefined, 200)
  },

  async getDiscovery(): Promise<DiscoveryCandidate[]> {
    // Real candidates come from the Go backend; fall back to mock data when
    // the server isn't running so the page still renders.
    try {
      return await fetchJSON<DiscoveryCandidate[]>('/api/v1/discovery')
    } catch {
      return delay(clone(mockDashboard.discovery))
    }
  },

  async updateDiscovery(id: string, payload: DiscoveryEditPayload): Promise<DiscoveryCandidate> {
    return fetchJSON<DiscoveryCandidate>(`/api/v1/discovery/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  async updateDiscoveryStatus(id: string, status: DiscoveryCandidate['status']): Promise<DiscoveryCandidate> {
    return fetchJSON<DiscoveryCandidate>(`/api/v1/discovery/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },
}
