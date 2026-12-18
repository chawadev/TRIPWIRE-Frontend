import { useState } from 'react'
import { Plus, Trash2, CheckCircle2 } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { useUI } from '../../app/uiContext'
import { useAppData } from '../../services/store'
import type { LifecycleStatus } from '../../types'

interface AssumptionDraft { statement: string; confidence: 'High' | 'Medium' | 'Low'; description: string }

const emptyAssumption = (): AssumptionDraft => ({ statement: '', confidence: 'Medium', description: '' })

const inputCls =
  'w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted/60 focus:border-action-blue/50 focus:outline-none'
const labelCls = 'mb-1.5 block text-[12.5px] font-medium text-ink'
const errorCls = 'mt-1 text-[12px] text-danger-fg'

export function RegisterDecisionModal() {
  const { registerOpen, setRegisterOpen } = useUI()
  const { registerDecision, projects, selectedProject } = useAppData()

  const [title, setTitle] = useState('')
  const [what, setWhat] = useState('')
  const [rationale, setRationale] = useState('')
  const [owner, setOwner] = useState('')
  const [lifecycle, setLifecycle] = useState<LifecycleStatus>('Active')
  const [reviewDate, setReviewDate] = useState('')
  const [project, setProject] = useState('')
  const [jiraRefs, setJiraRefs] = useState('')
  const [confluenceRefs, setConfluenceRefs] = useState('')
  const [assumptions, setAssumptions] = useState<AssumptionDraft[]>([emptyAssumption()])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const reset = () => {
    setTitle(''); setWhat(''); setRationale(''); setOwner('')
    setLifecycle('Active'); setReviewDate(''); setProject('')
    setJiraRefs(''); setConfluenceRefs('')
    setAssumptions([emptyAssumption()]); setErrors({}); setSuccess(false)
  }

  const close = () => { setRegisterOpen(false); setTimeout(reset, 250) }

  const setAssumption = (i: number, patch: Partial<AssumptionDraft>) =>
    setAssumptions(prev => prev.map((a, j) => (j === i ? { ...a, ...patch } : a)))

  const submit = async () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Decision title is required.'
    if (!what.trim()) e.what = 'Describe what was decided.'
    if (!owner.trim()) e.owner = 'Select or enter an owner.'
    if (!reviewDate) e.reviewDate = 'Choose a review date.'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSubmitting(true)
    await registerDecision({
      title: title.trim(),
      whatDecided: what.trim(),
      rationale: rationale.trim(),
      owner: owner.trim(),
      lifecycle,
      reviewDate,
      // Default to the sidebar's project scope; the backend also derives the
      // project from Jira refs when this is empty.
      project: project.trim() || selectedProject || undefined,
      jiraRefs: jiraRefs.split(',').map(s => s.trim()).filter(Boolean),
      confluenceRefs: confluenceRefs.split(',').map(s => s.trim()).filter(Boolean),
      assumptions: assumptions
        .filter(a => a.statement.trim())
        .map(a => ({ statement: a.statement.trim(), confidence: a.confidence, description: a.description.trim() || undefined })),
    })
    setSubmitting(false)
    setSuccess(true)
    setTimeout(close, 1100)
  }

  return (
    <Modal
      open={registerOpen}
      onClose={close}
      title={success ? 'Decision registered' : 'Register a decision'}
      subtitle={success ? undefined : 'Document an important technical or product decision and the assumptions behind it.'}
      width="max-w-3xl"
      footer={
        success ? undefined : (
          <>
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button variant="primary" onClick={submit} loading={submitting}>
              Register Decision
            </Button>
          </>
        )
      }
    >
      {success ? (
        <div className="flex flex-col items-center py-10 text-center">
          <CheckCircle2 size={40} className="text-status-healthy" />
          <p className="mt-3 text-[15px] font-medium text-ink">“{title}” is now being monitored.</p>
          <p className="mt-1 text-[13px] text-ink-muted">It will appear in Decisions and contribute to workspace health.</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <label htmlFor="rd-title" className={labelCls}>Decision title <span className="text-danger-fg">*</span></label>
            <input id="rd-title" className={inputCls} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Use MongoDB for transaction records" />
            {errors.title && <p className={errorCls}>{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rd-owner" className={labelCls}>Owner <span className="text-danger-fg">*</span></label>
              <input id="rd-owner" className={inputCls} value={owner} onChange={e => setOwner(e.target.value)} placeholder="e.g. Amara Osei" />
              {errors.owner && <p className={errorCls}>{errors.owner}</p>}
            </div>
            <div>
              <label htmlFor="rd-lifecycle" className={labelCls}>Lifecycle status</label>
              <select id="rd-lifecycle" className={inputCls} value={lifecycle} onChange={e => setLifecycle(e.target.value as LifecycleStatus)}>
                {['Active', 'Proposed', 'Under Review', 'Superseded', 'Reversed'].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rd-what" className={labelCls}>What was decided? <span className="text-danger-fg">*</span></label>
            <textarea id="rd-what" rows={2} className={inputCls} value={what} onChange={e => setWhat(e.target.value)} placeholder="The concrete choice that was made." />
            {errors.what && <p className={errorCls}>{errors.what}</p>}
          </div>

          <div>
            <label htmlFor="rd-why" className={labelCls}>Rationale</label>
            <textarea id="rd-why" rows={2} className={inputCls} value={rationale} onChange={e => setRationale(e.target.value)} placeholder="Why this choice over the alternatives." />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rd-review" className={labelCls}>Next review date <span className="text-danger-fg">*</span></label>
              <input id="rd-review" type="date" className={inputCls} value={reviewDate} onChange={e => setReviewDate(e.target.value)} />
              {errors.reviewDate && <p className={errorCls}>{errors.reviewDate}</p>}
            </div>
            <div>
              <label htmlFor="rd-project" className={labelCls}>Project</label>
              <input
                id="rd-project"
                className={inputCls}
                value={project}
                onChange={e => setProject(e.target.value)}
                placeholder={selectedProject ?? 'e.g. NXP'}
                list="rd-project-options"
              />
              <datalist id="rd-project-options">
                {projects.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
              </datalist>
              <p className="mt-1 text-[11.5px] text-ink-muted">Jira project key — defaults to the current filter or is derived from Jira refs.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rd-jira" className={labelCls}>Jira references</label>
              <input id="rd-jira" className={inputCls} value={jiraRefs} onChange={e => setJiraRefs(e.target.value)} placeholder="NXP-12, PAY-441" />
            </div>
            <div>
              <label htmlFor="rd-conf" className={labelCls}>Confluence references</label>
              <input id="rd-conf" className={inputCls} value={confluenceRefs} onChange={e => setConfluenceRefs(e.target.value)} placeholder="Launch strategy v3" />
            </div>
          </div>

          {/* Assumptions */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={labelCls + ' mb-0'}>Assumptions</span>
              <Button variant="subtle" size="sm" onClick={() => setAssumptions(prev => [...prev, emptyAssumption()])} icon={<Plus size={13} />}>
                Add Assumption
              </Button>
            </div>
            <div className="space-y-3">
              {assumptions.map((a, i) => (
                <div key={i} className="rounded-[12px] border border-line bg-canvas/50 p-3.5">
                  <div className="flex items-start gap-2">
                    <input
                      className={inputCls + ' flex-1'}
                      value={a.statement}
                      onChange={e => setAssumption(i, { statement: e.target.value })}
                      placeholder="e.g. Integration completes before launch"
                      aria-label={`Assumption ${i + 1}`}
                    />
                    {assumptions.length > 1 && (
                      <button
                        onClick={() => setAssumptions(prev => prev.filter((_, j) => j !== i))}
                        aria-label="Remove assumption"
                        className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-white hover:text-danger-fg"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <select
                      value={a.confidence}
                      onChange={e => setAssumption(i, { confidence: e.target.value as AssumptionDraft['confidence'] })}
                      aria-label="Confidence level"
                      className="h-8 rounded-[8px] border border-line bg-white px-2 text-[12.5px] text-ink focus:border-action-blue/50 focus:outline-none"
                    >
                      {['High', 'Medium', 'Low'].map(c => <option key={c}>{c}</option>)}
                    </select>
                    <input
                      className={inputCls + ' flex-1 !py-1.5 text-[12.5px]'}
                      value={a.description}
                      onChange={e => setAssumption(i, { description: e.target.value })}
                      placeholder="Optional context"
                      aria-label="Assumption context"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
