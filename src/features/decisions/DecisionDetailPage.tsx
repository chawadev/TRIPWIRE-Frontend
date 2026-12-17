import { useState } from 'react'
import { ArrowLeft, ExternalLink, FileText, GitBranch, History, Radar, ShieldAlert, Zap } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { HealthBadge, LifecycleBadge } from '../../components/ui/Badge'
import { Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { SkeletonPanel } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'
import type { EvidenceLink } from '../../types'

const evidenceIcon = { jira: GitBranch, confluence: FileText, commit: GitBranch, finding: ShieldAlert } as const

export function DecisionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { decisions, findings, loading, generateTripwires } = useAppData()
  const { openPanel } = useUI()
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)

  const decision = decisions.find(d => d.id === id || d.reference === id)
  const relatedFindings = decision ? findings.filter(f => f.decisionId === decision.id) : []

  const findTripwires = async () => {
    if (!decision) return
    setScanning(true)
    setScanError(null)
    try {
      await generateTripwires(decision.id)
    } catch (e) {
      setScanError(e instanceof Error ? e.message : 'Tripwire generation failed')
    } finally {
      setScanning(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonPanel><div className="h-24" /></SkeletonPanel>
        <SkeletonPanel><div className="h-48" /></SkeletonPanel>
      </div>
    )
  }

  if (!decision) {
    return (
      <Panel>
        <div className="py-10 text-center">
          <h1 className="text-[18px] font-semibold text-ink">Decision not found</h1>
          <p className="mt-1 text-[13px] text-ink-muted">The decision “{id}” does not exist in this workspace.</p>
          <Link to="/decisions" className="mt-4 inline-block text-[13px] font-medium text-action-blue hover:underline">
            Back to decisions
          </Link>
        </div>
      </Panel>
    )
  }

  const meta: [string, string][] = [
    ['Owner', `${decision.owner} · ${decision.ownerRole}`],
    ['Created', decision.createdAt],
    ['Last reviewed', decision.lastReviewed],
    ['Next review', decision.nextReview],
    ['Health score', `${decision.healthScore}/100`],
  ]

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={14} /> Back
      </button>

      {/* Summary */}
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-canvas px-2 py-0.5 font-mono text-[12px] text-ink-muted">{decision.reference}</span>
              <LifecycleBadge status={decision.lifecycle} />
              <HealthBadge status={decision.health} />
            </div>
            <h1 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight text-ink">{decision.title}</h1>
            <p className="mt-1 text-[13px] text-ink-muted">{decision.project} · Registered {decision.createdAt}</p>
          </div>
          <button
            onClick={() =>
              openPanel({
                eyebrow: 'Quick view',
                title: decision.title,
                badge: <HealthBadge status={decision.health} />,
                children: (
                  <div className="space-y-4 text-[13px]">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">What was decided</div>
                      <p className="mt-1 text-ink">{decision.whatDecided}</p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Rationale</div>
                      <p className="mt-1 text-ink">{decision.whyDecided}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {meta.map(([k, v]) => (
                        <div key={k}>
                          <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{k}</div>
                          <div className="mt-0.5 text-ink">{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
                footer: (
                  <button
                    onClick={() => navigate(`/decisions/${decision.id}`)}
                    className="text-[13px] font-medium text-action-blue hover:underline"
                  >
                    Open full decision →
                  </button>
                ),
              })
            }
            className="rounded-[10px] border border-line bg-white px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-ink-muted/30"
          >
            Quick view
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-divider pt-4 sm:grid-cols-5">
          {meta.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{k}</dt>
              <dd className="mt-0.5 truncate text-[13px] font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Actual decision */}
        <Panel title="The decision">
          <div className="space-y-4 text-[13.5px] leading-relaxed">
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">What was decided</h3>
              <p className="mt-1 text-ink">{decision.whatDecided}</p>
            </div>
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Why it was decided</h3>
              <p className="mt-1 text-ink">{decision.whyDecided}</p>
            </div>
            {decision.alternatives.length > 0 && (
              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Alternatives considered</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink">
                  {decision.alternatives.map(a => <li key={a}>{a}</li>)}
                </ul>
              </div>
            )}
            {decision.rejected.length > 0 && (
              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">What was rejected</h3>
                <ul className="mt-1.5 space-y-2">
                  {decision.rejected.map(r => (
                    <li key={r.option} className="rounded-lg bg-canvas px-3 py-2">
                      <span className="font-medium text-ink">{r.option}</span>
                      <span className="text-ink-muted"> — {r.reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Panel>

        {/* Assumptions */}
        <Panel title="Assumptions" pad={false}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-divider">
                <th className="px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Assumption</th>
                <th className="px-3 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Confidence</th>
                <th className="px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Status</th>
              </tr>
            </thead>
            <tbody>
              {decision.assumptions.map(a => (
                <tr key={a.id} className="border-b border-divider/70 last:border-0">
                  <td className="px-5 py-3 text-[13px] text-ink">
                    {a.statement}
                    {a.description && <div className="mt-0.5 text-[12px] text-ink-muted">{a.description}</div>}
                  </td>
                  <td className="px-3 py-3 text-[13px] text-ink-muted">{a.confidence}</td>
                  <td className="px-5 py-3">
                    <AssumptionStatus status={a.status} />
                  </td>
                </tr>
              ))}
              {decision.assumptions.length === 0 && (
                <tr><td colSpan={3} className="px-5 py-6 text-center text-[13px] text-ink-muted">No assumptions recorded.</td></tr>
              )}
            </tbody>
          </table>
        </Panel>
      </div>

      {/* Tripwires */}
      <Panel
        title={
          <span className="flex items-center justify-between gap-3">
            <span>Tripwires</span>
            <Button
              variant="subtle"
              size="sm"
              loading={scanning}
              disabled={decision.assumptions.length === 0}
              onClick={() => void findTripwires()}
              icon={<Radar size={14} />}
              title={decision.assumptions.length === 0 ? 'Add assumptions before scanning' : 'Ask Gemini to derive tripwires from this decision’s assumptions'}
            >
              Find Tripwires
            </Button>
          </span>
        }
        pad={false}
      >
        {scanError && (
          <div className="border-b border-divider bg-danger-bg/60 px-5 py-2.5 text-[12.5px] text-danger-fg">{scanError}</div>
        )}
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-divider">
              {['Tripwire', 'Condition', 'Source', 'Status', 'Last checked', 'Last result'].map(h => (
                <th key={h} className="px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted first:pl-5 last:pr-5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {decision.tripwires.map(t => (
              <tr key={t.id} className="border-b border-divider/70 last:border-0">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Zap size={13} className={t.status === 'Fired' ? 'text-danger-fg' : 'text-action-blue'} />
                    <div>
                      <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                        {t.name}
                        {(t.evaluationScope ?? (t.dataSource === 'Manual' ? 'External' : 'Connected')) === 'External' && (
                          <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-warning-fg">
                            External metrics
                          </span>
                        )}
                      </div>
                      {t.assumption && <div className="mt-0.5 max-w-[280px] truncate text-[11.5px] italic text-ink-muted">{t.assumption}</div>}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-[12.5px] text-ink-muted">
                  {t.conditionSummary}
                  {t.deadline && <div className="mt-0.5 text-[11.5px] text-ink-muted/70">by {t.deadline}</div>}
                  {t.externalMetrics && (
                    <div className="mt-1 max-w-[260px] text-[11.5px] text-warning-fg">Needs: {t.externalMetrics}</div>
                  )}
                </td>
                <td className="px-5 py-3 text-[12.5px] text-ink-muted">{t.dataSource}</td>
                <td className="px-5 py-3"><TripwirePill status={t.status} /></td>
                <td className="px-5 py-3 text-[12.5px] text-ink-muted">{t.lastChecked}</td>
                <td className="px-5 py-3 text-[12.5px] text-ink">{t.lastResult}</td>
              </tr>
            ))}
            {decision.tripwires.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-6 text-center text-[13px] text-ink-muted">
                  No tripwires monitoring this decision.{decision.assumptions.length > 0 && ' Use “Find Tripwires” to derive them from the assumptions above.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      {/* Evidence + history */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Evidence" pad={false}>
          <ul className="divide-y divide-divider/70">
            {decision.evidence.map((e: EvidenceLink, i) => {
              const Icon = evidenceIcon[e.type] ?? FileText
              return (
                <li key={i} className="flex items-center gap-3 px-5 py-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink-muted">
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-ink">{e.label}</div>
                    <div className="text-[12px] text-ink-muted">{e.detail}</div>
                  </div>
                  <ExternalLink size={13} className="text-ink-muted/50" />
                </li>
              )
            })}
            {decision.evidence.length === 0 && (
              <li className="px-5 py-6 text-center text-[13px] text-ink-muted">No linked evidence yet.</li>
            )}
          </ul>
          {relatedFindings.length > 0 && (
            <div className="border-t border-divider px-5 py-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Related findings</div>
              {relatedFindings.map(f => (
                <button
                  key={f.id}
                  onClick={() => navigate(`/findings/${f.id}`)}
                  className="block w-full rounded-lg px-2 py-1.5 text-left text-[13px] text-ink transition-colors hover:bg-canvas"
                >
                  {f.title} <span className="text-ink-muted">· {f.status}</span>
                </button>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="History" pad={false}>
          <ol className="divide-y divide-divider/70">
            {decision.history.map((h, i) => (
              <li key={i} className="flex items-start gap-3 px-5 py-3">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-soft text-brand-purple">
                  <History size={11} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink">{h.label}</span>
                    <span className="shrink-0 text-[11.5px] text-ink-muted tabular-nums">{h.date}</span>
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-ink-muted">{h.detail}</div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  )
}

function AssumptionStatus({ status }: { status: 'Valid' | 'Invalidated' | 'Unverified' }) {
  const cls =
    status === 'Valid' ? 'bg-success-bg text-success-fg'
    : status === 'Invalidated' ? 'bg-danger-bg text-danger-fg'
    : 'bg-neutral-bg text-neutral-fg'
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ${cls}`}>{status}</span>
}

function TripwirePill({ status }: { status: string }) {
  const cls =
    status === 'Fired' ? 'bg-danger-bg text-danger-fg'
    : status === 'Monitoring' ? 'bg-success-bg text-success-fg'
    : 'bg-neutral-bg text-neutral-fg'
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ${cls}`}>{status}</span>
}
