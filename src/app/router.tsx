import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { OverviewPage } from '../features/overview/OverviewPage'
import { DecisionsPage } from '../features/decisions/DecisionsPage'
import { DecisionDetailPage } from '../features/decisions/DecisionDetailPage'
import { TripwiresPage } from '../features/tripwires/TripwiresPage'
import { FindingsPage } from '../features/findings/FindingsPage'
import { FindingDetailPage } from '../features/findings/FindingDetailPage'
import { DiscoveryPage } from '../features/discovery/DiscoveryPage'
import { DecisionDebtPage } from '../features/debt/DecisionDebtPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { BackendPage } from '../features/backend/BackendPage'
import { RegisterDecisionModal } from '../features/decisions/RegisterDecisionModal'

export function AppRoutes() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="decisions" element={<DecisionsPage />} />
          <Route path="decisions/:id" element={<DecisionDetailPage />} />
          <Route path="tripwires" element={<TripwiresPage />} />
          <Route path="findings" element={<FindingsPage />} />
          <Route path="findings/:id" element={<FindingDetailPage />} />
          <Route path="discovery" element={<DiscoveryPage />} />
          <Route path="debt" element={<DecisionDebtPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="backend" element={<BackendPage />} />
          <Route path="*" element={<OverviewPage />} />
        </Route>
      </Routes>
      <RegisterDecisionModal />
    </HashRouter>
  )
}
