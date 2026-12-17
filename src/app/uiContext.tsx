import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

export interface PanelContent {
  title: string
  eyebrow?: string
  badge?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

type Theme = 'light' | 'dark'

interface UIState {
  registerOpen: boolean
  setRegisterOpen: (v: boolean) => void
  panel: PanelContent | null
  openPanel: (p: PanelContent) => void
  closePanel: () => void
  mobileNavOpen: boolean
  setMobileNavOpen: (v: boolean) => void
  theme: Theme
  toggleTheme: () => void
}

const Ctx = createContext<UIState | null>(null)

export function UIProvider({ children }: { children: ReactNode }) {
  const [registerOpen, setRegisterOpen] = useState(false)
  const [panel, setPanel] = useState<PanelContent | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  // The .dark class is applied to <html> by the inline script in index.html
  // before first paint, so this initial read is already correct.
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  const openPanel = useCallback((p: PanelContent) => setPanel(p), [])
  const closePanel = useCallback(() => setPanel(null), [])

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      try {
        localStorage.setItem('tripwire-theme', next)
      } catch {
        // storage unavailable (private mode) — theme still applies for session
      }
      return next
    })
  }, [])

  return (
    <Ctx.Provider value={{ registerOpen, setRegisterOpen, panel, openPanel, closePanel, mobileNavOpen, setMobileNavOpen, theme, toggleTheme }}>
      {children}
    </Ctx.Provider>
  )
}

export function useUI(): UIState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useUI must be used within UIProvider')
  return ctx
}
