import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle, Bell, ChevronRight, Command, Compass, FileText, GitBranch, Menu, Moon, Search,
  Settings, Sun, LogOut, User, Zap, CalendarClock, type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Dropdown, DropdownItem } from '../ui/Dropdown'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'
import type { HealthStatus } from '../../types'
import { HealthBadge } from '../ui/Badge'

const routeNames: Record<string, string> = {
  '/': 'Overview',
  '/decisions': 'Decisions',
  '/tripwires': 'Tripwires',
  '/findings': 'Findings',
  '/discovery': 'Discovery',
  '/debt': 'Decision Debt',
  '/settings': 'Settings',
}

interface SearchResult {
  id: string
  title: string
  subtitle: string
  href: string
  icon: LucideIcon
  health?: HealthStatus
}

interface Notification {
  id: string
  icon: LucideIcon
  title: string
  detail: string
  time: string
  href?: string
}

/** Derive notifications from real tenant data — fired tripwires, new
 *  findings, reviews due soon and pending discovery candidates. */
function buildNotifications(
  tripwires: { id: string; name: string; decisionTitle: string; status: string; lastResult?: string }[],
  findings: { id: string; title: string; decisionTitle: string; status: string; detectedAt: string }[],
  decisions: { id: string; title: string; nextReview: string }[],
  discovery: { id: string; statement: string; status: string }[],
): Notification[] {
  const out: Notification[] = []
  const today = new Date().toISOString().slice(0, 10)
  for (const t of tripwires.filter(t => t.status === 'Fired')) {
    out.push({ id: `tw-${t.id}`, icon: Zap, title: 'Tripwire fired', detail: `${t.name} — ${t.decisionTitle}`, time: t.lastResult || '', href: '/tripwires' })
  }
  for (const f of findings.filter(f => f.status === 'New')) {
    out.push({ id: `f-${f.id}`, icon: AlertTriangle, title: 'New finding', detail: `${f.title} — ${f.decisionTitle}`, time: f.detectedAt.slice(0, 10), href: `/findings/${f.id}` })
  }
  for (const d of decisions.filter(d => d.nextReview && d.nextReview >= today && d.nextReview <= addDays(today, 14))) {
    out.push({ id: `r-${d.id}`, icon: CalendarClock, title: 'Review due soon', detail: `${d.title} — ${d.nextReview}`, time: '', href: `/decisions/${d.id}` })
  }
  const pending = discovery.filter(c => c.status === 'Pending').length
  if (pending > 0) {
    out.push({ id: 'dc-pending', icon: Compass, title: 'Discovery candidates', detail: `${pending} candidate${pending === 1 ? '' : 's'} awaiting review`, time: '', href: '/discovery' })
  }
  return out.slice(0, 8)
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function SearchBar() {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const { decisions, findings, tripwires } = useAppData()
  const boxRef = useRef<HTMLDivElement>(null)

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchResult[] = []
    for (const d of decisions) {
      if (`${d.title} ${d.reference} ${d.owner}`.toLowerCase().includes(q)) {
        out.push({ id: `d-${d.id}`, title: d.title, subtitle: `${d.reference} · ${d.owner}`, href: `/decisions/${d.id}`, icon: GitBranch, health: d.health })
      }
    }
    for (const f of findings) {
      if (`${f.title} ${f.decisionTitle}`.toLowerCase().includes(q)) {
        out.push({ id: `f-${f.id}`, title: f.title, subtitle: f.decisionTitle, href: `/findings/${f.id}`, icon: FileText })
      }
    }
    for (const t of tripwires) {
      if (`${t.name} ${t.decisionTitle} ${t.conditionSummary}`.toLowerCase().includes(q)) {
        out.push({ id: `t-${t.id}`, title: t.name, subtitle: `Tripwire · ${t.decisionTitle}`, href: '/tripwires', icon: Zap })
      }
    }
    return out.slice(0, 8)
  }, [query, decisions, findings, tripwires])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        boxRef.current?.querySelector('input')?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => { setActive(0) }, [query])

  const go = (href: string) => { setQuery(''); setOpen(false); navigate(href) }

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-[10px] border border-line bg-white/80 px-3 py-2 transition-colors focus-within:border-action-blue/50 focus-within:bg-white">
        <Search size={15} className="shrink-0 text-ink-muted" />
        <input
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
            if (e.key === 'Enter' && results[active]) go(results[active].href)
            if (e.key === 'Escape') { setOpen(false); (e.target as HTMLInputElement).blur() }
          }}
          placeholder="Search decisions, findings, tripwires..."
          aria-label="Global search"
          className="w-full bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted/70 focus:outline-none"
        />
        <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-line bg-canvas px-1.5 py-0.5 text-[10.5px] font-medium text-ink-muted sm:inline-flex">
          <Command size={10} />K
        </kbd>
      </div>
      <AnimatePresence>
        {open && query.trim() && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.14 }}
              className="glass-panel absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl"
            >
              {results.length === 0 ? (
                <div className="px-4 py-5 text-center text-[13px] text-ink-muted">No matches for “{query}”</div>
              ) : (
                <ul role="listbox" className="max-h-80 overflow-y-auto p-1.5">
                  {results.map((r, i) => (
                    <li key={r.id}>
                      <button
                        role="option"
                        aria-selected={i === active}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => go(r.href)}
                        className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${i === active ? 'bg-purple-soft/70' : 'hover:bg-canvas'}`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-canvas text-ink-muted">
                          <r.icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-ink">{r.title}</span>
                          <span className="block truncate text-[12px] text-ink-muted">{r.subtitle}</span>
                        </span>
                        {r.health && <HealthBadge status={r.health} />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function NotificationBell() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { tripwires, findings, decisions, discovery } = useAppData()
  const notifications = useMemo(
    () => buildNotifications(tripwires, findings, decisions, discovery),
    [tripwires, findings, decisions, discovery],
  )
  const unread = notifications.length // session-scoped: opening the panel marks nothing persistently
  return (
    <Dropdown
      open={open}
      onClose={() => setOpen(false)}
      align="right"
      width="w-80"
      trigger={
        <button
          onClick={() => setOpen(v => !v)}
          aria-label={`Notifications${unread ? `, ${unread} items` : ''}`}
          className="relative flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-ink"
        >
          <Bell size={17} />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-action-blue ring-2 ring-white" />}
        </button>
      }
    >
      <div className="flex items-center justify-between px-2.5 pb-1 pt-1.5">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-ink-muted">Notifications</span>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12.5px] text-ink-muted">Nothing needs attention right now.</div>
        ) : notifications.map(n => (
          <button
            key={n.id}
            onClick={() => { setOpen(false); if (n.href) navigate(n.href) }}
            className="flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-canvas"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-soft text-action-blue">
              <n.icon size={13} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{n.title}</span>
              <span className="block truncate text-[12px] text-ink-muted">{n.detail}</span>
              {n.time && <span className="mt-0.5 block text-[11px] text-ink-muted/70">{n.time}</span>}
            </span>
          </button>
        ))}
      </div>
    </Dropdown>
  )
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { user, site } = useAppData()
  const displayName = user?.displayName || 'TRIPWIRE user'
  const initials = displayName
    .split(/\s+/)
    .map(w => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <Dropdown
      open={open}
      onClose={() => setOpen(false)}
      align="right"
      width="w-52"
      trigger={
        <button
          onClick={() => setOpen(v => !v)}
          aria-label="Account menu"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-purple to-action-blue text-[12px] font-semibold text-on-accent ring-2 ring-white transition-transform hover:scale-[1.03]"
        >
          {initials || <User size={14} />}
        </button>
      }
    >
      <div className="border-b border-divider px-3 py-2.5">
        <div className="truncate text-[13px] font-semibold text-ink">{displayName}</div>
        <div className="truncate text-[12px] text-ink-muted">{site?.siteName || 'Connected workspace'}</div>
      </div>
      <div className="p-1">
        <DropdownItem icon={<User size={14} />} onClick={() => { setOpen(false); navigate('/settings') }}>Profile</DropdownItem>
        <DropdownItem icon={<Settings size={14} />} onClick={() => { setOpen(false); navigate('/settings') }}>Account settings</DropdownItem>
        <div className="my-1 border-t border-divider" />
        <DropdownItem icon={<LogOut size={14} />} danger onClick={() => setOpen(false)}>Sign out</DropdownItem>
      </div>
    </Dropdown>
  )
}

function ThemeToggle() {
  const { theme, toggleTheme } = useUI()
  const isDark = theme === 'dark'
  return (
    <button
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-muted transition-colors hover:bg-ink/[0.05] hover:text-ink"
    >
      {isDark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  )
}

export function Header() {
  const location = useLocation()
  const { setMobileNavOpen } = useUI()
  const { site } = useAppData()
  const workspaceName = site?.siteName || 'Workspace'
  const page = location.pathname.startsWith('/decisions/')
    ? 'Decision detail'
    : location.pathname.match(/^\/findings\/(.+)/)
      ? 'Finding detail'
      : routeNames[location.pathname] ?? 'Overview'

  return (
    <header className="glass-panel sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-white/70 px-5 lg:px-7">
      <button
        className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-muted hover:bg-ink/[0.05] lg:hidden"
        onClick={() => setMobileNavOpen(true)}
        aria-label="Open navigation"
      >
        <Menu size={18} />
      </button>

      <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-[13px] sm:flex">
        <span className="font-medium text-ink-muted">{workspaceName}</span>
        <ChevronRight size={13} className="text-ink-muted/50" />
        <span className="font-semibold text-ink">{page}</span>
      </nav>

      <div className="mx-auto w-full max-w-md px-2 sm:px-0">
        <SearchBar />
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <ThemeToggle />
        <NotificationBell />
        <ProfileMenu />
      </div>
    </header>
  )
}
