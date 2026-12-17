import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useUI } from '../../app/uiContext'

export function ContextPanel() {
  const { panel, closePanel } = useUI()

  return (
    <AnimatePresence>
      {panel && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-[2px] lg:hidden"
            onClick={closePanel}
          />
          <motion.aside
            role="complementary"
            aria-label="Context panel"
            initial={{ x: 480, opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 480, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="glass-panel fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col border-l border-white/80"
          >
            <div className="flex items-start justify-between gap-3 border-b border-divider px-5 py-4">
              <div className="min-w-0">
                {panel.eyebrow && (
                  <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-purple">{panel.eyebrow}</div>
                )}
                <h2 className="mt-0.5 truncate text-[15px] font-semibold text-ink">{panel.title}</h2>
                {panel.badge && <div className="mt-1.5">{panel.badge}</div>}
              </div>
              <button
                onClick={closePanel}
                aria-label="Close panel"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{panel.children}</div>
            {panel.footer && (
              <div className="border-t border-divider bg-canvas/50 px-5 py-3.5">{panel.footer}</div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
