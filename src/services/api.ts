import type {
  Decision,
  Finding,
  Tripwire,
  DiscoveryCandidate,
} from '../types'
import { mockDashboard } from '../data/mockDashboard'
import { apiUrl } from './backend'
import { backendCall, isForge } from './forge'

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

export interface TenantInfo {
  id: string
  installationId?: string
  siteUrl?: string
  siteName?: string
  status?: string
  projectKey?: string
  notifyEmail?: string
  notifyResolved?: boolean
}

export interface NewDecisionPayload {
  title: string
  whatDecided: string
  rationale: string
  owner: string
  lifecycle: Decision['lifecycle']
  reviewDate: string
  project?: string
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
  deadline?: string
  assumption?: string
}

export interface EvalSummary {
  tenantId: string
  evaluated: number
  violated: number
  resolved: number
  unknown: number
  healthy: number
  failed: number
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

/** Live progress of a backend pipeline job (GET /api/v1/jobs/status). */
export interface JobStatus {
  id: string
  kind: 'sync' | 'decision-setup' | 'evaluation' | string
  stage: string
  detail?: string
  startedAt: string
  updatedAt: string
  done: boolean
  error?: string
  note?: string
}

async function fetchJSON<T>(path: string, init?: RequestInit): Promise<T> {
  // Inside Forge, all backend traffic goes through the authenticated resolver
  // proxy — the shared secret and cloudId are attached server-side and the
  // browser never talks to the Go backend directly.
  if (await isForge()) {
    const method = init?.method ?? 'GET'
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
    return backendCall<T>(method, path, body)
  }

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
  /** Tenant/installation record for the caller — site name, sync project. */
  async getTenantCurrent(): Promise<TenantInfo | null> {
    try {
      return await fetchJSON<TenantInfo>('/api/v1/tenants/current')
    } catch {
      return null
    }
  },

  async getDecisions(): Promise<Decision[]> {
    try {
      return await fetchJSON<Decision[]>('/api/v1/decisions')
    } catch (e) {
      if (await isForge()) throw e // real tenant — surface the error, never mock
      return delay(clone(mockDashboard.decisions))
    }
  },

  async getDecision(id: string): Promise<Decision | undefined> {
    try {
      return await fetchJSON<Decision>(`/api/v1/decisions/${encodeURIComponent(id)}`)
    } catch (e) {
      if (await isForge()) throw e
      const d = mockDashboard.decisions.find(x => x.id === id || x.reference === id)
      return delay(d ? clone(d) : undefined, 180)
    }
  },

  async createDecision(payload: NewDecisionPayload): Promise<Decision> {
    try {
      return await fetchJSON<Decision>('/api/v1/decisions', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title,
          whatDecided: payload.whatDecided,
          rationale: payload.rationale,
          owner: payload.owner,
          lifecycle: payload.lifecycle,
          reviewDate: payload.reviewDate,
          project: payload.project,
          jiraRefs: payload.jiraRefs,
          confluenceRefs: payload.confluenceRefs,
          assumptions: payload.assumptions,
        }),
      })
    } catch (e) {
      if (await isForge()) throw e // never fabricate decisions for a real tenant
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
      project: payload.project || 'General',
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
    } catch (e) {
      if (await isForge()) throw e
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
    } catch (e) {
      if (await isForge()) throw e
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
    try {
      // Real path: POST /api/v1/tripwires persists the rule on the decision.
      return await fetchJSON<Tripwire>('/api/v1/tripwires', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch (e) {
      if (await isForge()) throw e // real tenant — surface the error, never mock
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
        deadline: payload.deadline,
        lastChecked: 'just now',
        lastResult: 'Awaiting first check',
        status: 'Monitoring',
      }
      mockDashboard.tripwires.push(tw)
      return delay(clone(tw), 480)
    }
  },

  /**
   * Manual "Evaluate All Tripwires" — POST /api/v1/tripwires/evaluate runs
   * the same engine the 5-minute scheduler uses, scoped to this tenant.
   */
  async evaluateTripwires(): Promise<EvalSummary> {
    return fetchJSON<EvalSummary>('/api/v1/tripwires/evaluate', { method: 'POST' })
  },

  /**
   * Latest background job for this tenant — evidence sync, post-confirm
   * tripwire generation, or tripwire evaluation. Null when idle.
   */
  async getJobStatus(): Promise<JobStatus | null> {
    const res = await fetchJSON<{ job: JobStatus | null }>('/api/v1/jobs/status')
    return res.job
  },

  /** Save where tripwire alert emails go + resolution preference. */
  async updateNotifyPrefs(email: string, notifyResolved: boolean): Promise<void> {
    try {
      await fetchJSON('/api/v1/tenants/notify', {
        method: 'PATCH',
        body: JSON.stringify({ email, notifyResolved }),
      })
    } catch (e) {
      if (await isForge()) throw e
    }
  },

  async getFindings(): Promise<Finding[]> {
    // Findings are embedded on decision docs; GET /findings flattens them.
    try {
      return await fetchJSON<Finding[]>('/api/v1/findings')
    } catch (e) {
      if (await isForge()) throw e
      return delay(clone(mockDashboard.findings))
    }
  },

  async updateFindingStatus(id: string, status: Finding['status']): Promise<Finding | undefined> {
    try {
      return await fetchJSON<Finding>(`/api/v1/findings/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
    } catch (e) {
      if (await isForge()) throw e
      const f = mockDashboard.findings.find(x => x.id === id)
      if (f) f.status = status
      return delay(f ? clone(f) : undefined, 200)
    }
  },

  async getDiscovery(): Promise<DiscoveryCandidate[]> {
    // Real candidates come from the Go backend; fall back to mock data when
    // the server isn't running so the page still renders.
    try {
      return await fetchJSON<DiscoveryCandidate[]>('/api/v1/discovery')
    } catch (e) {
      if (await isForge()) throw e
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
