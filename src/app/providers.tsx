import type { ReactNode } from 'react'
import { AppDataProvider } from '../services/store'
import { UIProvider } from './uiContext'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AppDataProvider>
      <UIProvider>{children}</UIProvider>
    </AppDataProvider>
  )
}
