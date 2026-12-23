import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './components/AuthProvider'
import { RequireAuth } from './components/RequireAuth'
import { AttendancePage } from './pages/AttendancePage'
import { AuthCallbackPage } from './pages/AuthCallbackPage'
import { DashboardLayout } from './components/DashboardLayout'
import { HistoryPage } from './pages/HistoryPage'
import { LoginPage } from './pages/LoginPage'
import { MonthlyPage } from './pages/MonthlyPage'
import { CompanyPage } from './pages/CompanyPage'
import { DashboardPage } from './pages/DashboardPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReportPage } from './pages/ReportPage'
import { SettingsPage } from './pages/SettingsPage'
import { WeeklyPage } from './pages/WeeklyPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route element={<RequireAuth />}>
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
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <Toaster position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
