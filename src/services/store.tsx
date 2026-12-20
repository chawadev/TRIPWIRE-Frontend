import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DashboardOverview, Decision, Finding, Tripwire, DiscoveryCandidate } from '../types'
import { api, type DecisionEditPayload, type DiscoveryEditPayload, type EvalSummary, type NewDecisionPayload, type NewTripwirePayload, type TenantInfo } from './api'
import { buildOverview, candidateMatchesProject, decisionMatchesProject, findingMatchesProject, tripwireMatchesProject } from './overview'
import { getForgeContext, getProjects as getForgeProjects, isForge, type ForgeProject } from './forge'

export interface ProjectOption {
  key: string
  name: string
}

export interface TenantSite {
  siteName: string
  siteUrl: string
  projectKey: string
}

export interface UserInfo {
  displayName: string
  accountId?: string
}

interface AppData {
  loading: boolean
  overview: DashboardOverview | null
  decisions: Decision[]
  tripwires: Tripwire[]
  findings: Finding[]
  discovery: DiscoveryCandidate[]
  /** Jira projects available to this installation (Forge) or derived from data (dev). */
  projects: ProjectOption[]
  /** Currently selected project filter; null = all projects. */
  selectedProject: string | null
  setSelectedProject: (key: string | null) => void
  /** False until the first-run onboarding flow is finished or skipped. */
  onboardingDone: boolean
  completeOnboarding: () => void
  /** Site/tenant identity for header + settings. */
  site: TenantSite | null
  /** Raw tenant record — carries notification preferences. */
  tenant: TenantInfo | null
  user: UserInfo | null
  /** Run the monitor engine over this tenant's tripwires now. */
  evaluateTripwires: () => Promise<EvalSummary>
  /** Save alert email + resolution preference on the tenant. */
  updateNotifyPrefs: (email: string, notifyResolved: boolean) => Promise<void>
  registerDecision: (payload: NewDecisionPayload) => Promise<Decision>
  updateDecision: (id: string, payload: DecisionEditPayload) => Promise<void>
  createTripwire: (payload: NewTripwirePayload) => Promise<Tripwire>
  generateTripwires: (decisionId: string) => Promise<Tripwire[]>
  updateFindingStatus: (id: string, status: Finding['status']) => Promise<void>
  updateDiscovery: (id: string, payload: DiscoveryEditPayload) => Promise<void>
  updateDiscoveryStatus: (id: string, status: DiscoveryCandidate['status']) => Promise<void>
  refresh: () => Promise<void>
}

const Ctx = createContext<AppData | null>(null)
const PROJECT_STORAGE_KEY = 'tripwire-project'
const ONBOARDING_STORAGE_KEY = 'tripwire-onboarding-done'

/** Project keys mentioned by a decision's reference/evidence ("NXP-1" → "NXP"). */
function keysFromText(...texts: (string | undefined)[]): string[] {
  const out = new Set<string>()
  for (const t of texts) {
    for (const m of (t ?? '').matchAll(/\b([A-Z][A-Z0-9]+)-\d+\b/g)) out.add(m[1])
  }
  return [...out]
}

/** Derive the project list when Forge isn't available (local dev). */
function deriveProjects(
  decisions: Decision[],
  discovery: DiscoveryCandidate[],
  tenant: TenantInfo | null,
): ProjectOption[] {
  const map = new Map<string, string>()
  const add = (key: string) => {
    const k = key.trim().toUpperCase()
    if (k && k !== 'GENERAL') map.set(k, k)
  }
  if (tenant?.projectKey) add(tenant.projectKey)
  for (const d of decisions) {
    if (d.project && d.project !== 'General') add(d.project)
    for (const k of keysFromText(d.reference, ...d.evidence.map(e => e.label))) add(k)
  }
  for (const c of discovery) {
    for (const e of c.evidence ?? []) {
      const m = e.sourceKey?.match(/^([A-Z][A-Z0-9]+)-\d+/)
      if (m) add(m[1])
    }
    for (const k of keysFromText(c.source)) add(k)
  }
  return [...map.entries()].map(([key, name]) => ({ key, name })).sort((a, b) => a.key.localeCompare(b.key))
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [decisionsRaw, setDecisionsRaw] = useState<Decision[]>([])
  const [tripwiresRaw, setTripwiresRaw] = useState<Tripwire[]>([])
  const [findingsRaw, setFindingsRaw] = useState<Finding[]>([])
  const [discoveryRaw, setDiscoveryRaw] = useState<DiscoveryCandidate[]>([])
  const [tenant, setTenant] = useState<TenantInfo | null>(null)
  const [forgeProjects, setForgeProjects] = useState<ForgeProject[] | null>(null)
  const [user, setUser] = useState<UserInfo | null>(null)
  const [selectedProject, setSelectedProjectState] = useState<string | null>(() => {
    try { return localStorage.getItem(PROJECT_STORAGE_KEY) } catch { return null }
  })

  const [onboardingDone, setOnboardingDone] = useState(() => {
    try { return localStorage.getItem(ONBOARDING_STORAGE_KEY) === '1' } catch { return false }
  })

  const completeOnboarding = () => {
    setOnboardingDone(true)
    try { localStorage.setItem(ONBOARDING_STORAGE_KEY, '1') } catch { /* storage unavailable */ }
  }

  const setSelectedProject = (key: string | null) => {
    setSelectedProjectState(key)
    try {
      if (key) localStorage.setItem(PROJECT_STORAGE_KEY, key)
      else localStorage.removeItem(PROJECT_STORAGE_KEY)
    } catch { /* storage unavailable */ }
  }

  // initial=true shows the full-screen gate spinner (first load only).
  // Silent refreshes must NOT toggle `loading` — Gate unmounts the whole
  // route tree while loading, which would remount pages and restart any
  // in-flight auto-sync (this caused an infinite sync loop).
  const load = async (initial = true) => {
    if (initial) setLoading(true)
    const [dec, tw, f, dc, t] = await Promise.all([
      api.getDecisions(),
      api.getTripwires(),
      api.getFindings(),
      api.getDiscovery(),
      api.getTenantCurrent(),
    ])
    setDecisionsRaw(dec)
    setTripwiresRaw(tw)
    setFindingsRaw(f)
    setDiscoveryRaw(dc)
    setTenant(t)
    if (initial) setLoading(false)
  }

  useEffect(() => {
    void load()
    // Identity + project catalogue are environment-specific: Forge resolvers
    // outside the iframe, derived data locally.
    void (async () => {
      if (await isForge()) {
        const ctx = await getForgeContext()
        if (ctx) {
          setUser(ctx.user ?? null)
          setTenant(prev => ({
            id: ctx.cloudId,
            siteUrl: ctx.siteUrl,
            siteName: ctx.siteName,
            projectKey: prev?.projectKey ?? '',
          }))
        }
        try {
          const res = await getForgeProjects()
          if (!res.error) setForgeProjects(res.projects)
        } catch { /* project list is best-effort */ }
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Project catalogue: real Jira projects inside Forge; derived keys in dev.
  const projects = useMemo<ProjectOption[]>(() => {
    if (forgeProjects) {
      return forgeProjects.map(p => ({ key: p.key, name: p.name || p.key }))
    }
    return deriveProjects(decisionsRaw, discoveryRaw, tenant)
  }, [forgeProjects, decisionsRaw, discoveryRaw, tenant])

  // Everything below is filtered by the selected project — pages consume
  // these arrays and automatically respect the global filter.
  const decisions = useMemo(
    () => decisionsRaw.filter(d => decisionMatchesProject(d, selectedProject)),
    [decisionsRaw, selectedProject],
  )
  const tripwires = useMemo(
    () => tripwiresRaw.filter(t => tripwireMatchesProject(t, decisionsRaw, selectedProject)),
    [tripwiresRaw, decisionsRaw, selectedProject],
  )
  const findings = useMemo(
    () => findingsRaw.filter(f => findingMatchesProject(f, decisionsRaw, selectedProject)),
    [findingsRaw, decisionsRaw, selectedProject],
  )
  const discovery = useMemo(
    () => discoveryRaw.filter(c => candidateMatchesProject(c, selectedProject)),
    [discoveryRaw, selectedProject],
  )
  const overview = useMemo(
    () => (loading ? null : buildOverview(decisions, tripwires, findings, discovery)),
    [loading, decisions, tripwires, findings, discovery],
  )

  const site = useMemo<TenantSite | null>(() => {
    if (!tenant && !forgeProjects) return null
    const name = tenant?.siteName || (forgeProjects ? 'Jira workspace' : 'Local workspace')
    return { siteName: name, siteUrl: tenant?.siteUrl ?? '', projectKey: tenant?.projectKey ?? '' }
  }, [tenant, forgeProjects])

  const value = useMemo<AppData>(() => ({
    loading,
    overview,
    decisions,
    tripwires,
    findings,
    discovery,
    projects,
    selectedProject,
    setSelectedProject,
    onboardingDone,
    completeOnboarding,
    site,
    tenant,
    user,
    evaluateTripwires: async () => {
      const sum = await api.evaluateTripwires()
      await load(false) // findings, health and tripwire states all changed
      return sum
    },
    updateNotifyPrefs: async (email, notifyResolved) => {
      await api.updateNotifyPrefs(email, notifyResolved)
      setTenant(prev => prev ? { ...prev, notifyEmail: email, notifyResolved } : prev)
    },
    refresh: () => load(false),
    async registerDecision(payload) {
      const d = await api.createDecision(payload)
      await load(false) // refetch so metrics/health reflect the new decision
      return d
    },
    async updateDecision(id, payload) {
      await api.updateDecision(id, payload)
      await load(false)
    },
    async createTripwire(payload) {
      const tw = await api.createTripwire(payload)
      setTripwiresRaw(prev => [...prev, tw])
      return tw
    },
    async generateTripwires(decisionId) {
      const tw = await api.generateTripwires(decisionId)
      await load(false) // refetch so the decision's embedded tripwires update everywhere
      return tw
    },
    async updateFindingStatus(id, status) {
      await api.updateFindingStatus(id, status)
      setFindingsRaw(prev => prev.map(f => (f.id === id ? { ...f, status } : f)))
    },
    async updateDiscovery(id, payload) {
      await api.updateDiscovery(id, payload)
      await load(false) // refetch so edits are reflected everywhere
    },
    async updateDiscoveryStatus(id, status) {
      await api.updateDiscoveryStatus(id, status)
      // Confirming creates a decision server-side — refetch everything so it
      // appears on the Decisions page immediately.
      await load(false)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [loading, overview, decisions, tripwires, findings, discovery, projects, selectedProject, onboardingDone, site, tenant, user])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppData(): AppData {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
