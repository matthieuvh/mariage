import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore, initAuthListener } from './stores/authStore'
import Layout from './components/layout/Layout'

// Lazy-loaded pages
const AuthPage = lazy(() => import('./pages/AuthPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const BudgetPage = lazy(() => import('./pages/BudgetPage'))
const VendorsPage = lazy(() => import('./pages/VendorsPage'))
const ShoppingPage = lazy(() => import('./pages/ShoppingPage'))
const PlanningPage = lazy(() => import('./pages/PlanningPage'))
const GuestsPage = lazy(() => import('./pages/GuestsPage'))
const SeatingPage = lazy(() => import('./pages/SeatingPage'))
const InspirationsPage = lazy(() => import('./pages/InspirationsPage'))
const SearchPage = lazy(() => import('./pages/SearchPage'))
const AssistantPage = lazy(() => import('./pages/AssistantPage'))

// Loading spinner
function PageSpinner() {
  return (
    <div className="min-h-screen bg-ecru flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-olive border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-olive font-medium">Chargement…</span>
      </div>
    </div>
  )
}

// Auth guard: redirects to /auth if not authenticated
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, initialized } = useAuthStore()

  if (!initialized) return <PageSpinner />
  if (!user) return <Navigate to="/auth" replace />
  return <>{children}</>
}

export default function App() {
  useEffect(() => {
    // Bootstrap Supabase auth listener — returns unsubscribe
    const unsubscribe = initAuthListener()
    return unsubscribe
  }, [])

  return (
    <Suspense fallback={<PageSpinner />}>
      <Routes>
        {/* Public route */}
        <Route path="/auth" element={<AuthPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="budget" element={<BudgetPage />} />
          <Route path="prestataires" element={<VendorsPage />} />
          <Route path="achats" element={<ShoppingPage />} />
          <Route path="planning" element={<PlanningPage />} />
          <Route path="invites" element={<GuestsPage />} />
          <Route path="plan-de-table" element={<SeatingPage />} />
          <Route path="inspirations" element={<InspirationsPage />} />
          <Route path="recherche" element={<SearchPage />} />
          <Route path="assistant" element={<AssistantPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
