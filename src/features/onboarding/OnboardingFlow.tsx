import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, BellRing, Check, ClipboardList, Mail, Search, Sparkles } from 'lucide-react'
import { useAppData } from '../../services/store'
import { selectProject } from '../../services/forge'
import { Button } from '../../components/ui/Button'
import ideasImg from '../../assets/illustrations/ideas_vn7a.svg'
import searchingImg from '../../assets/illustrations/searching_pqji.svg'
import chooseImg from '../../assets/illustrations/choose_5kz4.svg'
import winnerImg from '../../assets/illustrations/winner_x40e.svg'
import notifyImg from '../../assets/illustrations/notify_mail.svg'

/**
 * First-run onboarding: a 4-step flow shown once (persisted via the store)
 * that explains what Tripwire does and gets the user to pick a project
 * before landing on the dashboard.
 *
 * Illustrations are unDraw SVGs (open license) bundled by Vite so they
 * resolve correctly under Forge's relative base path.
 */

const TOTAL_STEPS = 5

const stepVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 48, scale: 0.98 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -48, scale: 0.98 }),
}

function Illustration({ src, alt }: { src: string; alt: string }) {
  return (
    <motion.img
      src={src}
      alt={alt}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
      className="mx-auto w-full max-w-[520px] select-none"
      draggable={false}
    />
  )
}

function ProgressDots({ step }: { step: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <motion.span
          key={i}
          layout
          className={`h-1.5 rounded-full transition-colors duration-300 ${
            i === step ? 'w-7 bg-action-blue' : i < step ? 'w-1.5 bg-action-blue/50' : 'w-1.5 bg-line'
          }`}
        />
      ))}
    </div>
  )
}

const ILLUSTRATIONS = [ideasImg, searchingImg, chooseImg, notifyImg, winnerImg]
const ILLUSTRATION_ALTS = [
  'Team brainstorming ideas',
  'Searching through ideas',
  'Choosing an option',
  'Envelope with a notification bell',
  'Success celebration',
]

export function OnboardingFlow() {
  const { projects, selectedProject, setSelectedProject, user, site, completeOnboarding, updateNotifyPrefs } = useAppData()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  // Project pick defaults to whatever is already selected, else "all".
  const [pick, setPick] = useState<string>(selectedProject ?? '__all__')
  // Notification email step state.
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifyResolved, setNotifyResolved] = useState(true)
  const [notifyBusy, setNotifyBusy] = useState(false)
  const [notifyError, setNotifyError] = useState<string | null>(null)

  const go = (next: number) => {
    setDir(next > step ? 1 : -1)
    setStep(next)
  }

  // Persist the project pick both locally (sidebar filter) and on the
  // tenant record — the backend copy is what lets Discovery auto-sync on
  // the very first visit without asking for the project again.
  const persistPick = (key: string | null) => {
    setSelectedProject(key)
    if (key) void selectProject(key).catch(() => { /* non-Forge/dev: local pick is enough */ })
  }

  const finish = (path?: string) => {
    if (step === 2) {
      persistPick(pick === '__all__' ? null : pick)
    }
    completeOnboarding()
    navigate(path ?? '/')
  }

  const projectName = pick === '__all__' ? null : projects.find(p => p.key === pick)?.name ?? pick

  const persistProject = () => persistPick(pick === '__all__' ? null : pick)

  // Step 3 → 4: save the alert email (optional) then advance. An invalid
  // address blocks; an empty one skips silently; a backend failure shows an
  // error but the user can still skip for now.
  const continueFromNotify = async () => {
    const em = notifyEmail.trim()
    if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      setNotifyError('Enter a valid email address, or leave it empty to skip.')
      return
    }
    if (em) {
      setNotifyBusy(true)
      setNotifyError(null)
      try {
        await updateNotifyPrefs(em, notifyResolved)
      } catch {
        setNotifyBusy(false)
        setNotifyError('Could not save — check your connection, or skip for now and set it later in Settings.')
        return
      }
      setNotifyBusy(false)
    }
    go(4)
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-canvas">
      {/* Decorative purple strips */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-24 top-[-10%] h-[480px] w-[420px] rounded-full bg-brand-purple/10 blur-3xl" />
        <div className="absolute -right-32 bottom-[-15%] h-[520px] w-[460px] rounded-full bg-action-blue/10 blur-3xl" />
        <div className="absolute left-[8%] top-0 h-1.5 w-40 rounded-full bg-gradient-to-r from-brand-purple to-action-blue opacity-70" />
        <div className="absolute bottom-0 right-[12%] h-1.5 w-56 rounded-full bg-gradient-to-r from-action-blue to-brand-purple opacity-50" />
        <div className="absolute left-0 top-1/3 hidden h-[70%] w-2.5 rounded-r-full bg-gradient-to-b from-brand-purple/80 via-brand-purple/40 to-transparent lg:block" />
        <div className="absolute right-0 top-1/4 hidden h-[55%] w-2.5 rounded-l-full bg-gradient-to-b from-action-blue/60 via-action-blue/25 to-transparent lg:block" />
      </div>

      {/* Top bar: wordmark + skip */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10 lg:px-14">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand-purple shadow-[0_2px_8px_rgba(100,60,187,0.35)]">
            <Sparkles size={15} className="text-on-accent" />
          </span>
          <span className="text-[16px] font-semibold tracking-tight text-ink">Tripwire</span>
        </div>
        {step < TOTAL_STEPS - 1 && (
          <button
            onClick={() => finish()}
            className="text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Skip setup
          </button>
        )}
      </header>

      {/* Main split layout */}
      <main className="relative z-10 flex flex-1 items-center px-6 pb-8 sm:px-10 lg:px-14">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* Illustration panel */}
          <div className="relative hidden lg:block">
            <div className="absolute inset-0 -m-6 rounded-[28px] bg-gradient-to-br from-purple-pale via-blue-pale/60 to-transparent" />
            <div className="relative rounded-[28px] border border-white/60 bg-white/50 px-8 py-10 backdrop-blur-sm">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, scale: 0.96, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.02, y: -12 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                >
                  <Illustration src={ILLUSTRATIONS[step]} alt={ILLUSTRATION_ALTS[step]} />
                </motion.div>
              </AnimatePresence>
              {/* floating accent chips */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-3 top-8 flex items-center gap-2 rounded-[12px] border border-line bg-white px-3.5 py-2.5 shadow-[0_6px_20px_rgba(23,25,35,0.10)]"
              >
                <span className="h-2 w-2 rounded-full bg-status-healthy" />
                <span className="text-[12px] font-medium text-ink">Tripwire active</span>
              </motion.div>
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                className="absolute -left-4 bottom-10 flex items-center gap-2 rounded-[12px] border border-line bg-white px-3.5 py-2.5 shadow-[0_6px_20px_rgba(23,25,35,0.10)]"
              >
                <BellRing size={13} className="text-brand-purple" />
                <span className="text-[12px] font-medium text-ink">3 decisions watched</span>
              </motion.div>
            </div>
          </div>

          {/* Content panel */}
          <div className="mx-auto w-full max-w-xl">
            {/* Mobile illustration */}
            <div className="mb-6 lg:hidden">
              <Illustration src={ILLUSTRATIONS[step]} alt={ILLUSTRATION_ALTS[step]} />
            </div>

            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={step}
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                {step === 0 && (
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-soft px-3 py-1 text-[12px] font-medium text-brand-purple">
                      <Sparkles size={12} /> Your team's decision watchdog
                    </span>
                    <h1 className="mt-4 text-[34px] font-bold leading-[1.1] tracking-tight text-ink sm:text-[42px]">
                      Never let a decision
                      <br />
                      go <span className="text-brand-purple">quiet</span>.
                    </h1>
                    <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted">
                      Tripwire reads your Jira projects, finds the decisions buried in tickets
                      and comments — then watches them and taps you on the shoulder the moment
                      reality drifts from what you decided.
                    </p>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <h1 className="text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">
                      How Tripwire works
                    </h1>
                    <p className="mt-2 text-[14.5px] text-ink-muted">
                      Three moves, zero spreadsheets.
                    </p>
                    <div className="mt-7 space-y-5">
                      {[
                        {
                          icon: Search,
                          title: 'Discover',
                          body: 'Gemini reads your issues and comments to surface the decisions your team actually made.',
                        },
                        {
                          icon: ClipboardList,
                          title: 'Register',
                          body: 'Every decision gets a home — owner, rationale and the evidence behind it.',
                        },
                        {
                          icon: BellRing,
                          title: 'Watch',
                          body: 'Tripwires monitor them around the clock and raise a finding the moment an assumption breaks.',
                        },
                      ].map(({ icon: Icon, title, body }, i) => (
                        <div key={title} className="flex items-start gap-4">
                          <span className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-brand-purple to-action-blue text-on-accent shadow-[0_4px_14px_rgba(100,60,187,0.3)]">
                            <Icon size={19} />
                            <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-brand-purple shadow-sm">
                              {i + 1}
                            </span>
                          </span>
                          <div>
                            <p className="text-[15px] font-semibold text-ink">{title}</p>
                            <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-muted">{body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <h1 className="text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">
                      Where should Tripwire
                      <br />
                      stand guard?
                    </h1>
                    <p className="mt-2 text-[14.5px] text-ink-muted">
                      Pick a Jira project to focus on — or keep an eye on everything.
                    </p>
                    <div className="mt-6 grid gap-2.5">
                      <ProjectOption
                        active={pick === '__all__'}
                        onClick={() => setPick('__all__')}
                        title="All projects"
                        subtitle={site?.siteName ? `${site.siteName} workspace` : 'Every project in this site'}
                      />
                      {projects.map(p => (
                        <ProjectOption
                          key={p.key}
                          active={pick === p.key}
                          onClick={() => setPick(p.key)}
                          title={p.name}
                          subtitle={p.key}
                          badge={p.key}
                        />
                      ))}
                      {projects.length === 0 && (
                        <p className="rounded-[12px] border border-dashed border-line bg-white/60 px-4 py-3 text-[13px] text-ink-muted">
                          No projects found yet — you can pick one later from the sidebar.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-soft px-3 py-1 text-[12px] font-medium text-action-blue">
                      <Mail size={12} /> Stay in the loop
                    </span>
                    <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">
                      Where should we
                      <br />
                      send your alerts?
                    </h1>
                    <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-ink-muted">
                      Tripwire only emails when something needs attention — a new finding,
                      a severity increase, or a resolution. Never for healthy checks.
                    </p>
                    <div className="mt-6">
                      <input
                        type="email"
                        value={notifyEmail}
                        onChange={e => { setNotifyEmail(e.target.value); setNotifyError(null) }}
                        onKeyDown={e => { if (e.key === 'Enter') continueFromNotify() }}
                        placeholder="you@company.com"
                        className="h-11 w-full rounded-[12px] border border-line bg-white px-4 text-[14px] text-ink placeholder:text-ink-muted/60 focus:border-action-blue/50 focus:outline-none"
                      />
                      <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-[13px] text-ink-muted">
                        <input
                          type="checkbox"
                          checked={notifyResolved}
                          onChange={e => setNotifyResolved(e.target.checked)}
                          className="h-4 w-4 rounded border-line accent-[#236afc]"
                        />
                        Also email me when findings resolve
                      </label>
                      {notifyError && <p className="mt-2 text-[12.5px] text-red-600">{notifyError}</p>}
                      {!notifyEmail && !notifyError && (
                        <p className="mt-2 text-[12px] text-ink-muted">Optional — leave empty to skip. You can set this later in Settings.</p>
                      )}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-soft px-3 py-1 text-[12px] font-medium text-action-blue">
                      <Check size={12} strokeWidth={3} /> Setup complete
                    </span>
                    <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight text-ink sm:text-[36px]">
                      You're all set
                      {user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}.
                    </h1>
                    <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted">
                      {projectName ? (
                        <>
                          Tripwire is now watching{' '}
                          <span className="font-semibold text-ink">{projectName}</span>. Run your
                          first discovery to register the decisions hiding in your Jira issues.
                        </>
                      ) : (
                        <>
                          Tripwire is watching all your projects. Run your first discovery to
                          register the decisions hiding in your Jira issues.
                        </>
                      )}
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer: dots + nav */}
            <div className="mt-9 flex items-center justify-between">
              <div className="w-24">
                {step > 0 && step < TOTAL_STEPS - 1 && (
                  <Button variant="ghost" size="sm" icon={<ArrowLeft size={15} />} onClick={() => go(step - 1)}>
                    Back
                  </Button>
                )}
              </div>
              <ProgressDots step={step} />
              <div className="flex w-24 justify-end">
                {step === 0 && (
                  <Button variant="primary" onClick={() => go(1)}>
                    Set up <ArrowRight size={15} />
                  </Button>
                )}
                {(step === 1 || step === 2) && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      if (step === 2) persistProject()
                      go(step + 1)
                    }}
                  >
                    Continue <ArrowRight size={15} />
                  </Button>
                )}
                {step === 3 && (
                  <Button variant="primary" onClick={continueFromNotify} loading={notifyBusy}>
                    Continue <ArrowRight size={15} />
                  </Button>
                )}
                {step === 4 && (
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => finish('/')}>
                      Dashboard
                    </Button>
                    <Button variant="primary" onClick={() => finish('/discovery')}>
                      Start discovery
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function ProjectOption({
  active,
  onClick,
  title,
  subtitle,
  badge,
}: {
  active: boolean
  onClick: () => void
  title: string
  subtitle: string
  badge?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`group flex items-center gap-3.5 rounded-[14px] border px-4 py-3.5 text-left transition-all duration-150 ${
        active
          ? 'border-action-blue bg-blue-soft shadow-[0_0_0_1px_var(--color-action-blue),0_6px_16px_rgba(35,106,252,0.12)]'
          : 'border-line bg-white/80 hover:-translate-y-px hover:border-ink-muted/40 hover:bg-white hover:shadow-[0_6px_16px_rgba(23,25,35,0.07)]'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
          active ? 'border-action-blue bg-action-blue' : 'border-line bg-white group-hover:border-ink-muted/50'
        }`}
      >
        {active && <Check size={12} className="text-on-accent" strokeWidth={3} />}
      </span>
      {badge && (
        <span className="rounded-[7px] bg-purple-soft px-2 py-1 font-mono text-[11px] font-semibold text-brand-purple">
          {badge}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-medium text-ink">{title}</span>
        <span className="block truncate text-[12px] text-ink-muted">{subtitle}</span>
      </span>
    </button>
  )
}
