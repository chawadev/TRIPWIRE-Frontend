import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { useAppData } from '../../services/store'
import type { Decision, LifecycleStatus } from '../../types'

interface AssumptionDraft { id?: string; statement: string; confidence: 'High' | 'Medium' | 'Low'; description: string }

const emptyAssumption = (): AssumptionDraft => ({ statement: '', confidence: 'Medium', description: '' })

const inputCls =
  'w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted/60 focus:border-action-blue/50 focus:outline-none'
const labelCls = 'mb-1.5 block text-[12.5px] font-medium text-ink'
const errorCls = 'mt-1 text-[12px] text-danger-fg'

export function EditDecisionModal({ decision, onClose }: { decision: Decision | null; onClose: () => void }) {
  const { updateDecision, projects } = useAppData()

  const [title, setTitle] = useState('')
  const [what, setWhat] = useState('')
  const [rationale, setRationale] = useState('')
  const [owner, setOwner] = useState('')
  const [ownerRole, setOwnerRole] = useState('')
  const [lifecycle, setLifecycle] = useState<LifecycleStatus>('Active')
  const [nextReview, setNextReview] = useState('')
  const [project, setProject] = useState('')
  const [assumptions, setAssumptions] = useState<AssumptionDraft[]>([emptyAssumption()])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // Track which decision the form was initialised for so state resets per open.
  const [loadedFor, setLoadedFor] = useState<string | null>(null)

  if (decision && decision.id !== loadedFor) {
    setLoadedFor(decision.id)
    setTitle(decision.title)
    setWhat(decision.whatDecided)
    setRationale(decision.whyDecided)
    setOwner(decision.owner)
    setOwnerRole(decision.ownerRole)
    setLifecycle(decision.lifecycle)
    setNextReview(decision.nextReview)
    setProject(decision.project)
    setAssumptions(
      decision.assumptions.length
        ? decision.assumptions.map(a => ({ id: a.id, statement: a.statement, confidence: a.confidence, description: a.description ?? '' }))
        : [emptyAssumption()],
    )
    setErrors({})
    setSubmitError(null)
  }

  const setAssumption = (i: number, patch: Partial<AssumptionDraft>) =>
    setAssumptions(prev => prev.map((a, j) => (j === i ? { ...a, ...patch } : a)))

  const submit = async () => {
    if (!decision) return
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Decision title is required.'
    if (!what.trim()) e.what = 'Describe what was decided.'
    if (!owner.trim()) e.owner = 'Owner is required.'
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setSubmitting(true)
    setSubmitError(null)
    try {
      await updateDecision(decision.id, {
        title: title.trim(),
        whatDecided: what.trim(),
        rationale: rationale.trim(),
        owner: owner.trim(),
        ownerRole: ownerRole.trim(),
        lifecycle,
        nextReview,
        project: project.trim(),
        assumptions: assumptions
          .filter(a => a.statement.trim())
          .map(a => ({ id: a.id, statement: a.statement.trim(), confidence: a.confidence, description: a.description.trim() || undefined })),
      })
      onClose()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={decision !== null}
      onClose={() => !submitting && onClose()}
      title="Edit decision"
      subtitle={decision ? `${decision.reference} · changes are recorded in the decision's history` : undefined}
      width="max-w-3xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button variant="primary" onClick={submit} loading={submitting}>Save changes</Button>
        </>
      }
    >
      {decision && (
        <div className="space-y-5">
          {submitError && (
            <div className="rounded-[10px] border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-[13px] text-danger-fg">{submitError}</div>
          )}

          <div>
            <label htmlFor="ed-title" className={labelCls}>Decision title <span className="text-danger-fg">*</span></label>
            <input id="ed-title" className={inputCls} value={title} onChange={e => setTitle(e.target.value)} />
            {errors.title && <p className={errorCls}>{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="ed-what" className={labelCls}>What was decided? <span className="text-danger-fg">*</span></label>
            <textarea id="ed-what" rows={2} className={inputCls} value={what} onChange={e => setWhat(e.target.value)} />
            {errors.what && <p className={errorCls}>{errors.what}</p>}
          </div>

          <div>
            <label htmlFor="ed-why" className={labelCls}>Rationale</label>
            <textarea id="ed-why" rows={2} className={inputCls} value={rationale} onChange={e => setRationale(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-owner" className={labelCls}>Owner <span className="text-danger-fg">*</span></label>
              <input id="ed-owner" className={inputCls} value={owner} onChange={e => setOwner(e.target.value)} />
              {errors.owner && <p className={errorCls}>{errors.owner}</p>}
            </div>
            <div>
              <label htmlFor="ed-role" className={labelCls}>Owner role</label>
              <input id="ed-role" className={inputCls} value={ownerRole} onChange={e => setOwnerRole(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ed-lifecycle" className={labelCls}>Lifecycle</label>
              <select id="ed-lifecycle" className={inputCls} value={lifecycle} onChange={e => setLifecycle(e.target.value as LifecycleStatus)}>
                {['Active', 'Proposed', 'Under Review', 'Superseded', 'Reversed'].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="ed-review" className={labelCls}>Next review</label>
              <input id="ed-review" type="date" className={inputCls} value={nextReview} onChange={e => setNextReview(e.target.value)} />
            </div>
            <div>
              <label htmlFor="ed-project" className={labelCls}>Project</label>
              <input id="ed-project" className={inputCls} value={project} onChange={e => setProject(e.target.value)} list="ed-project-options" />
              <datalist id="ed-project-options">
                {projects.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
              </datalist>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={labelCls + ' mb-0'}>Assumptions</span>
              <Button variant="subtle" size="sm" onClick={() => setAssumptions(prev => [...prev, emptyAssumption()])} icon={<Plus size={13} />}>
                Add Assumption
              </Button>
            </div>
            <div className="space-y-3">
              {assumptions.map((a, i) => (
                <div key={a.id ?? `new-${i}`} className="rounded-[12px] border border-line bg-canvas/50 p-3.5">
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
