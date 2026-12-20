import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AttendancePage } from './pages/AttendancePage'
import { DashboardLayout } from './components/DashboardLayout'
import { HistoryPage } from './pages/HistoryPage'
import { MonthlyPage } from './pages/MonthlyPage'
import { CompanyPage } from './pages/CompanyPage'
import { DashboardPage } from './pages/DashboardPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportPage } from './pages/ReportPage'
import { SettingsPage } from './pages/SettingsPage'
import { WeeklyPage } from './pages/WeeklyPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="profile"
            element={<ProfilePage />}
          />
          <Route
            path="company"
            element={<CompanyPage />}
          />
          <Route
            path="attendance"
            element={<AttendancePage />}
          />
          <Route
            path="weekly"
            element={<WeeklyPage />}
          />
          <Route
            path="monthly"
            element={<MonthlyPage />}
          />
          <Route
            path="reports/generate"
            element={<ReportPage />}
          />
          <Route
            path="reports/history"
            element={<HistoryPage />}
          />
          <Route
            path="settings"
            element={<SettingsPage />}
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  )
}

export default App
