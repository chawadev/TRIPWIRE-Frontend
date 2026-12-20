import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2, ExternalLink, FolderKanban, GitBranch, Loader2,
  Lock, Search, ShieldCheck, TriangleAlert, Zap,
} from 'lucide-react'
import { Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { SkeletonPanel } from '../../components/ui/Skeleton'
import {
  getForgeContext, getProjectDetails, getProjects, selectProject, syncProject,
  type ForgeContext, type ForgeProject, type ForgeSyncResult, type ProjectDetails,
} from '../../services/forge'

type LoadState = 'loading' | 'ready' | 'permission-denied' | 'error'

const PROJECT_TYPE_LABELS: Record<string, string> = {
  software: 'Software',
  service_desk: 'Service desk',
  product_discovery: 'Product discovery',
}

/**
 * Forge onboarding + project sync panel. Only rendered inside the Forge
 * iframe — it drives the whole "connect Jira → pick project → sync" flow
 * through resolvers, so no credentials or project keys are ever typed.
 */
export function ProjectSyncPanel({ onSynced, preferredKey }: { onSynced: () => void; preferredKey?: string }) {
  const [ctx, setCtx] = useState<ForgeContext | null>(null)
  const [state, setState] = useState<LoadState>('loading')
  const [projects, setProjects] = useState<ForgeProject[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const [query, setQuery] = useState('')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [details, setDetails] = useState<ProjectDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<ForgeSyncResult | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)

  const load = async () => {
    setState('loading')
    setErrorMsg('')
    try {
      const [context, result] = await Promise.all([getForgeContext(), getProjects()])
      setCtx(context)
      if (result.error === 'permission-denied') {
        setState('permission-denied')
        setErrorMsg(result.message || 'Missing Jira permissions')
        return
      }
      if (result.error) {
        setState('error')
        setErrorMsg(result.message || 'Failed to load projects')
        return
      }
      setProjects(result.projects)
      setState('ready')
    } catch (e) {
      setState('error')
      setErrorMsg(e instanceof Error ? e.message : 'Failed to initialise')
    }
  }

  useEffect(() => { void load() }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(p => `${p.name} ${p.key}`.toLowerCase().includes(q))
  }, [projects, query])

  const select = async (p: ForgeProject) => {
    setSelectedKey(p.key)
    setDetails(null)
    setSyncResult(null)
    setSyncError(null)
    setDetailsLoading(true)
    try {
      const res = await getProjectDetails(p.key)
      if (res.error) {
        setSyncError(res.message || 'Could not load project details')
      } else {
        setDetails(res.project ?? null)
      }
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Could not load project details')
    } finally {
      setDetailsLoading(false)
    }
  }

  const runSync = async (key?: string) => {
    const k = key ?? selectedKey
    if (!k) return
    setSyncing(true)
    setSyncResult(null)
    setSyncError(null)
    try {
      // Persist the choice on the tenant record, then run the pipeline.
      // selectProject stores projectKey — that's what lets future page
      // loads auto-sync without asking again.
      await selectProject(k)
      const res = await syncProject(k)
      setSyncResult(res)
      onSynced()
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  // Auto-sync on load: once projects are known, pick the connected project
  // (tenant.projectKey, passed down as preferredKey) — or the only project
  // when there's just one — and start discovery immediately. The user can
  // still pick a different project and re-sync manually.
  const autoRan = useRef(false)
  useEffect(() => {
    if (state !== 'ready' || autoRan.current || syncing) return
    const target =
      projects.find(p => p.key.toUpperCase() === (preferredKey ?? '').toUpperCase()) ??
      (projects.length === 1 ? projects[0] : undefined)
    if (!target) return
    autoRan.current = true
    void select(target) // highlights the card + loads its details
    void runSync(target.key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, projects, preferredKey])

  return (
    <Panel title="Connect your Jira project">
      <div className="space-y-5">
        {/* Step 1 — what TRIPWIRE accesses and why */}
        <div className="flex items-start gap-3 rounded-[12px] border border-line bg-canvas/50 px-4 py-3.5">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-brand-purple" />
          <div className="text-[13px] leading-relaxed text-ink-muted">
            <span className="font-medium text-ink">What TRIPWIRE accesses.</span>{' '}
            With your approval it can <strong>browse Jira projects</strong> and{' '}
            <strong>read issues and comments</strong> to find decisions your team
            made in passing. It never writes to Jira, never sees your credentials,
            and each installation's data stays isolated.
            {ctx?.siteUrl && (
              <>
                {' '}Connected to{' '}
                <a href={ctx.siteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-action-blue hover:underline">
                  {ctx.siteName || ctx.siteUrl.replace(/^https?:\/\//, '')} <ExternalLink size={11} />
                </a>
              </>
            )}
          </div>
        </div>

        {/* Loading */}
        {state === 'loading' && (
          <div className="space-y-3">
            <SkeletonPanel><div className="h-10" /></SkeletonPanel>
            <SkeletonPanel><div className="h-10" /></SkeletonPanel>
            <SkeletonPanel><div className="h-10" /></SkeletonPanel>
          </div>
        )}

        {/* Permission denied */}
        {state === 'permission-denied' && (
          <div className="rounded-[12px] border border-warning/30 bg-warning-bg px-4 py-4">
            <div className="flex items-start gap-3">
              <Lock size={17} className="mt-0.5 shrink-0 text-warning-fg" />
              <div>
                <div className="text-[13.5px] font-medium text-ink">Jira access not approved yet</div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">{errorMsg}</p>
                <p className="mt-2 text-[12.5px] text-ink-muted">
                  Open <strong>Apps → Manage your apps → TRIPWIRE</strong> in Atlassian
                  administration and approve the requested Jira permissions, then retry.
                </p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => void load()}>
                  Check again
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Generic error */}
        {state === 'error' && (
          <div className="flex items-start gap-3 rounded-[12px] border border-danger/25 bg-danger-bg px-4 py-3.5">
            <TriangleAlert size={16} className="mt-0.5 shrink-0 text-danger-fg" />
            <div className="flex-1">
              <div className="text-[13px] font-medium text-danger-fg">{errorMsg}</div>
              <Button variant="secondary" size="sm" className="mt-2" onClick={() => void load()}>Retry</Button>
            </div>
          </div>
        )}

        {/* Project selection */}
        {state === 'ready' && (
          <>
            {projects.length === 0 ? (
              <div className="rounded-[12px] border border-dashed border-line px-4 py-8 text-center">
                <FolderKanban size={22} className="mx-auto text-ink-muted/50" />
                <div className="mt-2 text-[13.5px] font-medium text-ink">No Jira projects found</div>
                <p className="mt-1 text-[12.5px] text-ink-muted">
                  TRIPWIRE can see no projects on this site. Check that the app has
                  browse-projects permission, or that projects exist.
                </p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                  <input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={`Search ${projects.length} projects…`}
                    aria-label="Search projects"
                    className="h-9 w-full rounded-[10px] border border-line bg-white pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-muted/70 focus:border-action-blue/50 focus:outline-none"
                  />
                </div>
                <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filtered.map(p => {
                    const active = selectedKey === p.key
                    return (
                      <button
                        key={p.id}
                        onClick={() => void select(p)}
                        className={`flex items-center gap-3 rounded-[12px] border px-3.5 py-3 text-left transition-colors ${
                          active ? 'border-brand-purple/50 bg-purple-soft/50' : 'border-line bg-white hover:border-ink-muted/30 hover:bg-canvas/50'
                        }`}
                      >
                        {p.avatarUrl ? (
                          <img src={p.avatarUrl} alt="" className="h-8 w-8 rounded-md" />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-canvas text-ink-muted">
                            <FolderKanban size={15} />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-ink">{p.name}</span>
                          <span className="block text-[11.5px] text-ink-muted">
                            {p.key} · {PROJECT_TYPE_LABELS[p.projectTypeKey] ?? p.projectTypeKey}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                  {filtered.length === 0 && (
                    <div className="col-span-full py-6 text-center text-[12.5px] text-ink-muted">No projects match “{query}”.</div>
                  )}
                </div>
              </>
            )}

            {/* Selected project details + sync */}
            {selectedKey && (
              <div className="rounded-[12px] border border-line bg-canvas/40 px-4 py-3.5">
                {detailsLoading ? (
                  <div className="flex items-center gap-2 text-[13px] text-ink-muted">
                    <Loader2 size={14} className="animate-spin" /> Loading project details…
                  </div>
                ) : details ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
                        <GitBranch size={14} className="text-brand-purple" />
                        {details.name}
                        <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">{details.key}</span>
                      </div>
                      <div className="mt-1 text-[12px] text-ink-muted">
                        {details.issueCount !== null
                          ? `Sync will scan up to 25 of ${details.issueCount} issues and their comments.`
                          : 'Sync will scan the most recently updated issues and their comments.'}{' '}
                        Only new or changed evidence is sent to Gemini — unchanged issues are skipped.
                      </div>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={syncing}
                      disabled={!details}
                      onClick={() => void runSync()}
                      icon={syncing ? undefined : <Zap size={14} />}
                    >
                      {syncing ? 'Syncing…' : 'Start discovery'}
                    </Button>
                  </div>
                ) : (
                  <div className="text-[12.5px] text-ink-muted">Select a project to see sync scope.</div>
                )}
              </div>
            )}

            {syncing && (
              <div className="flex items-center gap-2.5 rounded-[12px] border border-brand-purple/25 bg-purple-soft/60 px-4 py-3 text-[13px] text-ink">
                <Loader2 size={14} className="animate-spin text-brand-purple" />
                Fetching issues & comments from Jira — backend stages appear in the banner above.
              </div>
            )}

            {syncError && (
              <div className="rounded-[10px] border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-[12.5px] text-danger-fg">{syncError}</div>
            )}

            {syncResult && (
              <div className="flex items-start gap-2.5 rounded-[12px] border border-success/25 bg-success-bg px-4 py-3">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-success-fg" />
                <div className="text-[12.5px] leading-relaxed text-ink">
                  <span className="font-medium">Sync complete for {selectedKey}.</span>{' '}
                  {syncResult.empty
                    ? 'No issues found in this project.'
                    : `Scanned ${syncResult.issuesScanned} issues (${syncResult.issuesSkipped} unchanged, skipped) — found ${syncResult.candidatesFound} candidates: ${syncResult.candidatesSaved} new, ${syncResult.candidatesUpdated} updated${syncResult.duplicates > 0 ? `, ${syncResult.duplicates} duplicates` : ''}${syncResult.rejected > 0 ? `, ${syncResult.rejected} rejected` : ''}.`}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Panel>
  )
}
