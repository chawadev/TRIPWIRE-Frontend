import { motion } from 'framer-motion'
import {
  LayoutDashboard, GitBranch, Zap, Search, Compass, Landmark, Settings, Server,
  Layers, ChevronDown, FolderKanban,
} from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { CountBadge } from '../ui/Badge'
import { Dropdown, DropdownItem, DropdownLabel } from '../ui/Dropdown'
import { Logo } from './Logo'
import { useState } from 'react'
import { useAppData } from '../../services/store'
import { useUI } from '../../app/uiContext'

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [projOpen, setProjOpen] = useState(false)
  const { setMobileNavOpen } = useUI()
  const close = () => { onNavigate?.(); setMobileNavOpen(false) }
  const { projects, selectedProject, setSelectedProject, site, tripwires, findings } = useAppData()

  const firedCount = tripwires.filter(t => t.status === 'Fired').length
  const newFindings = findings.filter(f => f.status === 'New').length

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/decisions', label: 'Decisions', icon: GitBranch },
    { to: '/tripwires', label: 'Tripwires', icon: Zap, badge: firedCount },
    { to: '/findings', label: 'Findings', icon: Search, badge: newFindings },
    { to: '/discovery', label: 'Discovery', icon: Compass },
    { to: '/debt', label: 'Decision Debt', icon: Landmark },
  ]

  const selected = projects.find(p => p.key === selectedProject)
  const scopeLabel = selectedProject ? selected?.name || selectedProject : 'All projects'

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-4 pt-5">
        <Logo />
      </div>

      {/* Project scope — filters every page. Lists the installation's real
          Jira projects inside Forge; derived keys when developing locally. */}
      <div className="px-3">
        <Dropdown
          open={projOpen}
          onClose={() => setProjOpen(false)}
          width="w-full"
          trigger={
            <button
              onClick={() => setProjOpen(v => !v)}
              className="flex w-full items-center gap-2.5 rounded-[10px] border border-line bg-white/80 px-3 py-2 text-left transition-colors hover:border-ink-muted/30"
              title={site?.siteName ? `Workspace: ${site.siteName}` : undefined}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-soft text-brand-purple">
                <FolderKanban size={14} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ink">{scopeLabel}</span>
                <span className="block truncate text-[10.5px] text-ink-muted">
                  {selectedProject ? 'Project filter' : `${projects.length} project${projects.length === 1 ? '' : 's'} · All`}
                </span>
              </span>
              <ChevronDown size={14} className={`shrink-0 text-ink-muted transition-transform ${projOpen ? 'rotate-180' : ''}`} />
            </button>
          }
        >
          <DropdownLabel>Scope</DropdownLabel>
          <DropdownItem onClick={() => { setSelectedProject(null); setProjOpen(false) }}>
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-canvas text-ink-muted">
              <Layers size={12} />
            </span>
            <span>
              <span className="block text-[13px] font-medium text-ink">All projects</span>
              <span className="block text-[11px] text-ink-muted">Everything TRIPWIRE tracks</span>
            </span>
            {!selectedProject && <span className="ml-auto text-[11px] font-semibold text-brand-purple">●</span>}
          </DropdownItem>
          {projects.map(p => (
            <DropdownItem key={p.key} onClick={() => { setSelectedProject(p.key); setProjOpen(false) }}>
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-purple-soft text-[10px] font-bold text-brand-purple">
                {p.key.slice(0, 2)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink">{p.name}</span>
                <span className="block text-[11px] text-ink-muted">{p.key}</span>
              </span>
              {selectedProject === p.key && <span className="ml-auto text-[11px] font-semibold text-brand-purple">●</span>}
            </DropdownItem>
          ))}
          {projects.length === 0 && (
            <div className="px-3 py-2 text-[12px] text-ink-muted">
              No projects yet — sync one from the Discovery page.
            </div>
          )}
        </Dropdown>
      </div>

      <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Primary">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={close}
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
                <item.icon size={16} strokeWidth={2} className={isActive ? 'text-brand-purple' : 'text-ink-muted group-hover:text-ink'} />
                <span className="flex-1">{item.label}</span>
                {item.badge ? <CountBadge count={item.badge} active={isActive} /> : null}
              </>
            )}
          </NavLink>
        ))}
        <div className="my-3 border-t border-divider" />
        <NavLink
          to="/settings"
          onClick={close}
          className={({ isActive }) =>
            `group relative flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors duration-150
            ${isActive ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.04] hover:text-ink'}`
          }
        >
          <Settings size={16} className="text-ink-muted" />
          <span>Settings</span>
        </NavLink>
        <NavLink
          to="/backend"
          onClick={close}
          className={({ isActive }) =>
            `group relative flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] font-medium transition-colors duration-150
            ${isActive ? 'bg-purple-soft text-brand-purple' : 'text-ink-muted hover:bg-ink/[0.04] hover:text-ink'}`
          }
        >
          <Server size={16} className="text-ink-muted" />
          <span>Backend</span>
        </NavLink>
      </nav>

      <WorkspaceHealth />
    </div>
  )
}

function WorkspaceHealth() {
  const { overview } = useAppData()
  const score = overview?.workspaceHealth ?? 0
  return (
    <div className="px-3 pb-4 pt-2">
      <div className="rounded-[12px] border border-line bg-white/70 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted">Workspace Health</span>
          <span className="text-[11px] font-medium text-ink-muted">{overview?.workspaceHealthLabel ?? '—'}</span>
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
