import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar, SidebarContent } from './Sidebar'
import { ContextPanel } from './ContextPanel'
import { JobStatusBanner } from '../ui/JobStatusBanner'
import { useUI } from '../../app/uiContext'

export function AppLayout() {
  const location = useLocation()
  const { mobileNavOpen, setMobileNavOpen } = useUI()

  return (
    <div className="min-h-screen bg-canvas">
      {/* Ambient backdrop tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(900px 480px at 85% -10%, rgba(100,60,187,0.06), transparent 60%), radial-gradient(800px 420px at -10% 30%, rgba(35,106,252,0.05), transparent 55%)',
        }}
      />
      <Sidebar />

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px] lg:hidden"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ duration: 0.2 }}
              className="glass-sidebar fixed inset-y-0 left-0 z-50 w-[272px] lg:hidden"
            >
              <button
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 rounded-lg p-1.5 text-ink-muted hover:bg-ink/[0.05]"
              >
                <X size={16} />
              </button>
              <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="relative flex min-h-screen flex-col lg:pl-[248px]">
        <Header />
        <JobStatusBanner />
        <main className="flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-7 lg:pt-7">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mx-auto max-w-[1200px]"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <ContextPanel />
    </div>
  )
}
