import { motion } from 'framer-motion'
import {
  LayoutDashboard, GitBranch, Zap, Search, Compass, Landmark, Settings, Server,
  Building2, ChevronDown,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { CountBadge } from '../ui/Badge'
import { Dropdown, DropdownItem, DropdownLabel } from '../ui/Dropdown'
import { Logo } from './Logo'
import { useState } from 'react'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/decisions', label: 'Decisions', icon: GitBranch },
  { to: '/tripwires', label: 'Tripwires', icon: Zap, badge: 3 },
  { to: '/findings', label: 'Findings', icon: Search, badge: 5 },
  { to: '/discovery', label: 'Discovery', icon: Compass },
  { to: '/debt', label: 'Decision Debt', icon: Landmark },
]

function NavItem({ to, label, icon: Icon, end, badge, onClick }: {
  to: string; label: string; icon: typeof LayoutDashboard; end?: boolean; badge?: number; onClick?: () => void
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `group relative flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors duration-150
        ${isActive ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.04] hover:text-ink'}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="nav-indicator"
              className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-brand-purple"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <Icon size={16} strokeWidth={2} className={isActive ? 'text-brand-purple' : 'text-ink-muted group-hover:text-ink'} />
          <span className="flex-1">{label}</span>
          {badge ? <CountBadge count={badge} active={isActive} /> : null}
        </>
      )}
    </NavLink>
  )
}

function WorkspaceHealth() {
  const { overview } = useAppData()
  const score = overview?.workspaceHealth ?? 72
  return (
    <div className="rounded-[12px] border border-line bg-white/70 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">Workspace Health</span>
        <span className="text-[11px] font-medium text-ink-muted">{overview?.workspaceHealthLabel ?? 'Needs attention'}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-[22px] font-semibold leading-none text-ink tabular-nums">{score}</span>
        <span className="text-[12px] text-ink-muted">/ 100</span>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-divider">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.9, ease: 'easeOut', delay: 0.4 }}
          className="h-full rounded-full bg-gradient-to-r from-brand-purple to-action-blue"
        />
      </div>
    </div>
  )
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [wsOpen, setWsOpen] = useState(false)
  const { setMobileNavOpen } = useUI()
  const close = () => { onNavigate?.(); setMobileNavOpen(false) }

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-4 pt-5">
        <Logo />
      </div>

      <div className="px-3">
        <Dropdown
          open={wsOpen}
          onClose={() => setWsOpen(false)}
          width="w-full"
          trigger={
            <button
              onClick={() => setWsOpen(v => !v)}
              className="flex w-full items-center gap-2.5 rounded-[10px] border border-line bg-white/80 px-3 py-2 text-left transition-colors hover:border-ink-muted/30"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-soft text-brand-purple">
                <Building2 size={14} />
              </span>
              <span className="flex-1 truncate text-[13px] font-semibold text-ink">Nexora Technologies</span>
              <ChevronDown size={14} className={`text-ink-muted transition-transform ${wsOpen ? 'rotate-180' : ''}`} />
            </button>
          }
        >
          <DropdownLabel>Workspaces</DropdownLabel>
          <DropdownItem onClick={() => setWsOpen(false)}>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-soft text-[10px] font-bold text-brand-purple">NX</span>
            Nexora Technologies
          </DropdownItem>
          <DropdownItem onClick={() => setWsOpen(false)}>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-soft text-[10px] font-bold text-action-blue">NX</span>
            Nexora Sandbox
          </DropdownItem>
          <DropdownItem onClick={() => setWsOpen(false)}>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-canvas text-[10px] font-bold text-ink-muted">+</span>
            Create workspace
          </DropdownItem>
        </Dropdown>
      </div>

      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Primary">
        {navItems.map(item => (
          <NavItem key={item.to} {...item} onClick={close} />
        ))}
        <div className="my-3 border-t border-divider" />
        <NavItem to="/settings" label="Settings" icon={Settings} onClick={close} />
        <NavItem to="/backend" label="Backend" icon={Server} onClick={close} />
      </nav>

      <div className="px-3 pb-4 pt-2">
        <WorkspaceHealth />
      </div>
    </div>
  )
}

export function Sidebar() {
  const location = useLocation()
  return (
    <aside className="glass-sidebar fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col lg:flex" aria-label="Sidebar">
      {/* remount nav indicator per route to avoid layout animation jump */}
      <SidebarContent key={location.pathname} />
    </aside>
  )
}
