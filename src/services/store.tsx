import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DashboardOverview, Decision, Finding, Tripwire, DiscoveryCandidate } from '../types'
import { api, type DecisionEditPayload, type DiscoveryEditPayload, type NewDecisionPayload, type NewTripwirePayload } from './api'

interface AppData {
  loading: boolean
  overview: DashboardOverview | null
  decisions: Decision[]
  tripwires: Tripwire[]
  findings: Finding[]
  discovery: DiscoveryCandidate[]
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

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [tripwires, setTripwires] = useState<Tripwire[]>([])
  const [findings, setFindings] = useState<Finding[]>([])
  const [discovery, setDiscovery] = useState<DiscoveryCandidate[]>([])

  const load = async () => {
    setLoading(true)
    const [ov, dec, tw, f, dc] = await Promise.all([
      api.getOverview(),
      api.getDecisions(),
      api.getTripwires(),
      api.getFindings(),
      api.getDiscovery(),
    ])
    setOverview(ov)
    setDecisions(dec)
    setTripwires(tw)
    setFindings(f)
    setDiscovery(dc)
    setLoading(false)
  }

  useEffect(() => { void load() }, [])

  const value = useMemo<AppData>(() => ({
    loading,
    overview,
    decisions,
    tripwires,
    findings,
    discovery,
    refresh: load,
    async registerDecision(payload) {
      const d = await api.createDecision(payload)
      await load() // refetch so metrics/health reflect the new decision
      return d
    },
    async updateDecision(id, payload) {
      await api.updateDecision(id, payload)
      await load()
    },
    async createTripwire(payload) {
      const tw = await api.createTripwire(payload)
      setTripwires(prev => [...prev, tw])
      return tw
    },
    async generateTripwires(decisionId) {
      const tw = await api.generateTripwires(decisionId)
      await load() // refetch so the decision's embedded tripwires update everywhere
      return tw
    },
    async updateFindingStatus(id, status) {
      await api.updateFindingStatus(id, status)
      setFindings(prev => prev.map(f => (f.id === id ? { ...f, status } : f)))
    },
    async updateDiscovery(id, payload) {
      await api.updateDiscovery(id, payload)
      await load() // refetch so edits are reflected everywhere
    },
    async updateDiscoveryStatus(id, status) {
      await api.updateDiscoveryStatus(id, status)
      // Confirming creates a decision server-side — refetch everything so it
      // appears on the Decisions page immediately.
      await load()
    },
  }), [loading, overview, decisions, tripwires, findings, discovery])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppData(): AppData {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
