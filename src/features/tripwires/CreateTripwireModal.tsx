import { useState } from 'react'
import { ArrowRight, Check, Zap } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { useAppData } from '../../services/store'

interface Props { open: boolean; onClose: () => void }

const conditionTypes = [
  { id: 'jira-overdue', label: 'Jira issue overdue', desc: 'Fires when a linked Jira issue passes its due date.', source: 'Jira' as const },
  { id: 'bug-threshold', label: 'Bug count exceeds threshold', desc: 'Fires when unresolved bugs in a project cross a limit.', source: 'Jira' as const },
  { id: 'jira-blocked', label: 'Jira issue becomes blocked', desc: 'Fires when a linked issue is marked blocked.', source: 'Jira' as const },
  { id: 'scope-change', label: 'Scope changes', desc: 'Fires when epic scope or story points change.', source: 'Jira' as const },
  { id: 'review-date', label: 'Decision reaches review date', desc: 'Fires on the decision\u2019s scheduled review date.', source: 'Manual' as const },
  { id: 'confluence-check', label: 'Confluence page check', desc: 'Fires when a linked Confluence page is missing or stale.', source: 'Confluence' as const },
]

const inputCls =
  'w-full rounded-[10px] border border-line bg-white px-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted/60 focus:border-action-blue/50 focus:outline-none'
const labelCls = 'mb-1.5 block text-[12.5px] font-medium text-ink'

export function CreateTripwireModal({ open, onClose }: Props) {
  const { decisions, createTripwire } = useAppData()
  const [step, setStep] = useState(0)
  const [decisionId, setDecisionId] = useState('')
  const [conditionId, setConditionId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [threshold, setThreshold] = useState('')
  const [deadline, setDeadline] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const condition = conditionTypes.find(c => c.id === conditionId)
  const decision = decisions.find(d => d.id === decisionId)

  const reset = () => {
    setStep(0); setDecisionId(''); setConditionId(''); setName(''); setDescription(''); setThreshold(''); setDeadline(''); setDone(false)
  }
  const close = () => { onClose(); setTimeout(reset, 250) }

  const canNext = step === 0 ? !!decisionId : step === 1 ? !!conditionId : step === 2 ? !!name.trim() : true

  const submit = async () => {
    setSubmitting(true)
    await createTripwire({
      decisionId,
      name: name.trim(),
      description: description.trim() || condition?.desc || '',
      conditionType: conditionId,
      conditionSummary: condition
        ? condition.id === 'bug-threshold' && threshold
          ? `Unresolved bugs exceed ${threshold}`
          : condition.desc
        : '',
      dataSource: condition?.source ?? 'Manual',
      ...(deadline ? { deadline } : {}),
      ...(decision?.assumptions[0]?.statement ? { assumption: decision.assumptions[0].statement } : {}),
    })
    setSubmitting(false)
    setDone(true)
    setTimeout(close, 1200)
  }

  const steps = ['Decision', 'Condition', 'Configure', 'Review']

  return (
    <Modal
      open={open}
      onClose={close}
      title={done ? 'Tripwire activated' : 'Create tripwire'}
      subtitle={done ? undefined : 'Define a monitoring rule that watches the conditions a decision depends on.'}
      width="max-w-xl"
      footer={
        done ? undefined : (
          <>
            {step > 0 && <Button variant="ghost" onClick={() => setStep(s => s - 1)}>Back</Button>}
            <div className="flex-1" />
            {step < 3 ? (
              <Button variant="primary" disabled={!canNext} onClick={() => setStep(s => s + 1)}>
                Continue <ArrowRight size={14} />
              </Button>
            ) : (
              <Button variant="primary" onClick={submit} loading={submitting}>
                Activate Tripwire
              </Button>
            )}
          </>
        )
      }
    >
      {done ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-status-healthy">
            <Check size={22} />
          </span>
          <p className="mt-3 text-[15px] font-medium text-ink">“{name}” is now monitoring.</p>
          <p className="mt-1 text-[13px] text-ink-muted">It will appear under Tripwires and alert on the decision when its condition fires.</p>
        </div>
      ) : (
        <div>
          {/* Stepper */}
          <ol className="mb-5 flex items-center gap-2">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10.5px] font-semibold
                  ${i < step ? 'bg-brand-purple text-on-accent' : i === step ? 'bg-purple-soft text-brand-purple ring-1 ring-brand-purple/40' : 'bg-canvas text-ink-muted'}`}>
                  {i < step ? <Check size={11} /> : i + 1}
                </span>
                <span className={`text-[12px] font-medium ${i === step ? 'text-ink' : 'text-ink-muted'}`}>{s}</span>
                {i < steps.length - 1 && <span className="mx-1 h-px w-4 bg-line" />}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className="space-y-2">
              <p className="text-[13px] text-ink-muted">Which decision does this tripwire protect?</p>
              <div className="max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
                {decisions.map(d => (
                  <button
                    key={d.id}
                    onClick={() => setDecisionId(d.id)}
                    className={`flex w-full items-center gap-3 rounded-[10px] border px-3.5 py-2.5 text-left transition-colors
                      ${decisionId === d.id ? 'border-brand-purple/50 bg-purple-soft/60' : 'border-line hover:border-ink-muted/30'}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-ink">{d.title}</span>
                      <span className="text-[12px] text-ink-muted">{d.reference} · {d.owner}</span>
                    </span>
                    {decisionId === d.id && <Check size={15} className="shrink-0 text-brand-purple" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {conditionTypes.map(c => (
                <button
                  key={c.id}
                  onClick={() => setConditionId(c.id)}
                  className={`rounded-[12px] border p-3.5 text-left transition-colors
                    ${conditionId === c.id ? 'border-brand-purple/50 bg-purple-soft/60' : 'border-line hover:border-ink-muted/30'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13.5px] font-medium text-ink">{c.label}</span>
                    {conditionId === c.id && <Check size={14} className="text-brand-purple" />}
                  </div>
                  <p className="mt-1 text-[12px] leading-snug text-ink-muted">{c.desc}</p>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Tripwire name</label>
                <input className={inputCls} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. MTN delivery deadline" />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea rows={2} className={inputCls} value={description} onChange={e => setDescription(e.target.value)} placeholder="What this rule watches and why it matters." />
              </div>
              {conditionId === 'bug-threshold' && (
                <div>
                  <label className={labelCls}>Bug threshold</label>
                  <input className={inputCls} value={threshold} onChange={e => setThreshold(e.target.value)} placeholder="e.g. 8" inputMode="numeric" />
                </div>
              )}
              <div>
                <label className={labelCls}>Deadline <span className="font-normal text-ink-muted">(optional — only for date-based rules)</span></label>
                <input type="date" className={inputCls} value={deadline} onChange={e => setDeadline(e.target.value)} />
                <p className="mt-1 text-[11.5px] text-ink-muted">Leave empty unless this rule should fire after a specific date. Never pre-filled — a deadline is only stored when you choose one.</p>
              </div>
              <div className="rounded-[10px] bg-blue-soft/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-info-fg">
                When this condition is met, TRIPWIRE records a finding, links it to the decision, and updates the decision\u2019s health.
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="rounded-[12px] border border-line bg-canvas/60 p-4">
                <div className="flex items-center gap-2 text-[13.5px] font-semibold text-ink"><Zap size={14} className="text-action-blue" /> {name || 'Untitled tripwire'}</div>
                <dl className="mt-3 space-y-2 text-[13px]">
                  <div className="flex justify-between gap-4"><dt className="text-ink-muted">Decision</dt><dd className="text-right font-medium text-ink">{decision?.title}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ink-muted">Condition</dt><dd className="text-right font-medium text-ink">{condition?.label}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ink-muted">Data source</dt><dd className="font-medium text-ink">{condition?.source}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-ink-muted">On fire</dt><dd className="text-right font-medium text-ink">Creates a finding + health review</dd></div>
                </dl>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
