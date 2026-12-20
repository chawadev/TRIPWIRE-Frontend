import { useEffect, useState } from 'react'
import { CheckCircle2, Compass, FileText, GitBranch, RefreshCw } from 'lucide-react'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { SkeletonPanel } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import { api, type SyncResult } from '../../services/api'
import { isForge, syncProject } from '../../services/forge'
import { useJobStatus } from '../../hooks/useJobStatus'
import { ProjectSyncPanel } from './ProjectSyncPanel'
import type { DiscoveryCandidate } from '../../types'

// The sync pipeline has distinct stages; we cycle through them as a loading
// indicator since the backend doesn't stream progress.
const SYNC_STAGES = [
  'Fetching Jira issues and comments…',
  'Building evidence bundle…',
  'Asking Gemini to find decisions…',
  'Validating quotes against evidence…',
  'Saving candidates…',
]

function ConfidencePill({ confidence }: { confidence: DiscoveryCandidate['confidence'] }) {
  const cls =
    confidence === 'High' ? 'bg-success-bg text-success-fg'
    : confidence === 'Medium' ? 'bg-warning-bg text-warning-fg'
    : 'bg-neutral-bg text-neutral-fg'
  return <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${cls}`}>{confidence} confidence</span>
}

export function DiscoveryPage() {
  const { discovery, loading, tenant, selectedProject, updateDiscoveryStatus, refresh } = useAppData()
  const [syncing, setSyncing] = useState(false)
  const [stage, setStage] = useState(0)
  const [result, setResult] = useState<SyncResult | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  // Inside Forge the sync flow is project-based (resolver → Jira asApp →
  // backend); standalone dev keeps the direct "Sync Jira" button.
  const [forgeMode, setForgeMode] = useState<boolean | null>(null)
  useEffect(() => { void isForge().then(setForgeMode) }, [])

  // Forge auto-sync lives in ProjectSyncPanel: once projects load it picks
  // the connected project (preferredKey) and starts discovery immediately.
  // This button remains as the manual "sync again" path.
  const [projectSyncing, setProjectSyncing] = useState(false)

  const runProjectSync = async () => {
    const key = preferredSyncKey
    if (!key) return
    setProjectSyncing(true)
    setResult(null)
    setSyncError(null)
    try {
      const res = await syncProject(key)
      setResult(res)
      await refresh()
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setProjectSyncing(false)
    }
  }

  // The project to sync: the tenant's stored choice, or — for tenants that
  // synced before projectKey was persisted — inferred from existing
  // discovery evidence (issue keys look like "NEX-12" → project "NEX").
  const preferredSyncKey = (() => {
    // tenant.projectKey (backend) → onboarding/sidebar pick (localStorage)
    // → inferred from existing discovery evidence.
    if (tenant?.projectKey) return tenant.projectKey
    if (selectedProject) return selectedProject
    for (const c of discovery) {
      for (const e of c.evidence ?? []) {
        const m = e.sourceKey?.match(/^([A-Za-z]+)-\d+/)
        if (m) return m[1].toUpperCase()
      }
      const m = c.source?.match(/\b([A-Z]{2,})-\d+/)
      if (m) return m[1]
    }
    return ''
  })()

  // Refresh page data whenever any backend pipeline job finishes — covers
  // post-sync evaluation, post-confirm tripwire generation + evaluation.
  useJobStatus(2500, () => { void refresh() })

  // Edit modal state
  const [editing, setEditing] = useState<DiscoveryCandidate | null>(null)
  const [editStatement, setEditStatement] = useState('')
  const [editRationale, setEditRationale] = useState('')
  const [editOwner, setEditOwner] = useState('')
  const [editConfidence, setEditConfidence] = useState<DiscoveryCandidate['confidence']>('Medium')
  const [editAssumptions, setEditAssumptions] = useState('')
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const openEdit = (c: DiscoveryCandidate) => {
    setEditing(c)
    setEditStatement(c.statement)
    setEditRationale(c.rationale)
    setEditOwner(c.owner)
    setEditConfidence(c.confidence)
    setEditAssumptions(c.suggestedAssumptions.join('\n'))
    setEditError(null)
  }

  const saveEdit = async (confirmAfter: boolean) => {
    if (!editing) return
    setSaving(true)
    setEditError(null)
    try {
      await api.updateDiscovery(editing.id, {
        statement: editStatement,
        rationale: editRationale,
        owner: editOwner,
        confidence: editConfidence,
        suggestedAssumptions: editAssumptions.split('\n').map(s => s.trim()).filter(Boolean),
      })
      if (confirmAfter) {
        await api.updateDiscoveryStatus(editing.id, 'Confirmed')
      }
      setEditing(null)
      await refresh()
    } catch (e) {
      setEditError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!syncing) return
    const t = setInterval(() => setStage(s => (s + 1) % SYNC_STAGES.length), 4000)
    return () => clearInterval(t)
  }, [syncing])

  const handleSync = async () => {
    setSyncing(true)
    setStage(0)
    setResult(null)
    setSyncError(null)
    try {
      const res = await api.syncJira()
      setResult(res)
      await refresh()
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Discovery"
        subtitle="Potential decisions found in Jira and Confluence that aren't formally registered yet. Human approval is required before a candidate becomes a decision."
        actions={
          forgeMode === false ? (
            <Button
              variant="primary"
              icon={<RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />}
              loading={syncing}
              onClick={handleSync}
            >
              {syncing ? 'Syncing…' : 'Sync Jira'}
            </Button>
          ) : forgeMode === true && preferredSyncKey ? (
            <Button
              variant="primary"
              icon={<RefreshCw size={15} className={projectSyncing ? 'animate-spin' : ''} />}
              loading={projectSyncing}
              onClick={() => void runProjectSync()}
            >
              {projectSyncing ? 'Syncing…' : `Sync ${preferredSyncKey}`}
            </Button>
          ) : undefined
        }
      />

      {forgeMode && <ProjectSyncPanel preferredKey={preferredSyncKey} onSynced={() => void refresh()} />}

      {projectSyncing && (
        <div className="flex items-center gap-3 rounded-[14px] border border-brand-purple/25 bg-purple-soft/60 px-5 py-4">
          <RefreshCw size={16} className="animate-spin text-brand-purple" />
          <div>
            <div className="text-[13.5px] font-medium text-ink">Fetching issues & comments from Jira…</div>
            <div className="mt-0.5 text-[12px] text-ink-muted">
              {preferredSyncKey} · backend stages appear in the banner above once evidence is submitted.
            </div>
          </div>
        </div>
      )}

      {syncing && (
        <div className="flex items-center gap-3 rounded-[14px] border border-brand-purple/25 bg-purple-soft/60 px-5 py-4">
          <RefreshCw size={16} className="animate-spin text-brand-purple" />
          <div>
            <div className="text-[13.5px] font-medium text-ink">{SYNC_STAGES[stage]}</div>
            <div className="mt-0.5 text-[12px] text-ink-muted">Scanning your Jira project with Gemini — this can take up to a minute.</div>
          </div>
        </div>
      )}

      {!syncing && result && (
        <div className="flex items-start gap-3 rounded-[14px] border border-success/25 bg-success-bg px-5 py-4">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success-fg" />
          <div className="text-[13.5px] text-ink">
            <span className="font-medium">Sync complete.</span>{' '}
            Scanned {result.issuesScanned} issues ({result.issuesSkipped} unchanged, skipped) and {result.commentsScanned} comments — found {result.candidatesFound} candidates:{' '}
            {result.candidatesSaved} new, {result.candidatesUpdated} updated
            {result.duplicates > 0 && `, ${result.duplicates} duplicates`}
            {result.rejected > 0 && `, ${result.rejected} rejected (failed validation)`}.
          </div>
        </div>
      )}

      {!syncing && syncError && (
        <div className="rounded-[14px] border border-danger/25 bg-danger-bg px-5 py-4 text-[13.5px] text-danger-fg">
          Sync failed: {syncError}. Make sure the backend is running and GEMINI_API_KEY is set, then try again.
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonPanel key={i}><div className="h-44" /></SkeletonPanel>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {discovery.map(c => {
            const pending = c.status === 'Pending'
            return (
              <Panel key={c.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Compass size={15} className="text-brand-purple" />
                    <ConfidencePill confidence={c.confidence} />
                  </div>
                  {c.status !== 'Pending' && (
                    <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${c.status === 'Confirmed' ? 'bg-success-bg text-success-fg' : 'bg-neutral-bg text-neutral-fg'}`}>
                      {c.status}
                    </span>
                  )}
                  {c.status === 'Confirmed' && c.decisionId && (
                    <span className="rounded-full bg-info-bg px-2.5 py-0.5 font-mono text-[11px] text-info-fg">
                      → {c.decisionId.slice(2, 10)}
                    </span>
                  )}
                </div>

                <blockquote className="mt-3 border-l-2 border-brand-purple/40 pl-3 text-[14.5px] font-medium leading-snug text-ink">
                  “{c.statement}”
                </blockquote>

                <div className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-muted">
                  {c.sourceType === 'jira' ? <GitBranch size={13} /> : <FileText size={13} />}
                  <span>{c.source}</span>
                  <span className="text-ink-muted/50">·</span>
                  <span>Possible owner: {c.owner}</span>
                </div>

                <div className="mt-3 rounded-[10px] bg-canvas/60 px-3.5 py-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Extracted rationale</div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink">{c.rationale}</p>
                </div>

                {(c.evidence?.length ?? 0) > 0 && (
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Source evidence</div>
                    <ul className="mt-1.5 space-y-1.5">
                      {c.evidence.map((e, i) => (
                        <li key={i} className="rounded-[8px] border border-line/70 bg-white/60 px-3 py-2">
                          <p className="text-[12.5px] italic leading-snug text-ink-muted">“{e.quote}”</p>
                          <div className="mt-1 font-mono text-[10.5px] text-ink-muted/70">
                            {e.sourceKey}
                            {e.commentId && ` · comment ${e.commentId}`}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {c.suggestedAssumptions.length > 0 && (
                  <div className="mt-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Suggested assumptions</div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12.5px] text-ink-muted">
                      {c.suggestedAssumptions.map(a => <li key={a}>{a}</li>)}
                    </ul>
                  </div>
                )}

                {pending && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-divider pt-4">
                    <Button variant="primary" size="sm" onClick={() => updateDiscoveryStatus(c.id, 'Confirmed')}>Confirm as Decision</Button>
                    <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>Edit and Confirm</Button>
                    <Button variant="ghost" size="sm" onClick={() => updateDiscoveryStatus(c.id, 'Dismissed')}>Dismiss</Button>
                  </div>
                )}
              </Panel>
            )
          })}
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={() => !saving && setEditing(null)}
        title="Edit candidate"
        subtitle="Refine the extracted decision before confirming it. Evidence stays linked to the original Jira source."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button variant="secondary" loading={saving} onClick={() => saveEdit(false)}>Save</Button>
            <Button variant="primary" loading={saving} onClick={() => saveEdit(true)}>Save & Confirm</Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            {editError && (
              <div className="rounded-[10px] border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger-fg">{editError}</div>
            )}
            <div>
              <label className="text-[12.5px] font-medium text-ink">Decision statement</label>
              <textarea
                value={editStatement}
                onChange={e => setEditStatement(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink outline-none focus:border-brand-purple/50"
              />
            </div>
            <div>
              <label className="text-[12.5px] font-medium text-ink">Rationale</label>
              <textarea
                value={editRationale}
                onChange={e => setEditRationale(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink outline-none focus:border-brand-purple/50"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[12.5px] font-medium text-ink">Owner</label>
                <input
                  value={editOwner}
                  onChange={e => setEditOwner(e.target.value)}
                  className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink outline-none focus:border-brand-purple/50"
                />
              </div>
              <div>
                <label className="text-[12.5px] font-medium text-ink">Confidence</label>
                <select
                  value={editConfidence}
                  onChange={e => setEditConfidence(e.target.value as DiscoveryCandidate['confidence'])}
                  className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink outline-none focus:border-brand-purple/50"
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[12.5px] font-medium text-ink">Suggested assumptions <span className="font-normal text-ink-muted">(one per line)</span></label>
              <textarea
                value={editAssumptions}
                onChange={e => setEditAssumptions(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink outline-none focus:border-brand-purple/50"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
