import { useState, useEffect } from 'react'
import { Outlet, useLocation, NavLink } from 'react-router-dom'
import {
  Home,
  CreditCard,
  Calendar,
  UserCheck,
  LogOut,
  Menu,
  X,
  Wifi,
  WifiOff,
  Bell,
} from 'lucide-react'
import { clsx } from 'clsx'
import { SidebarNav } from './Sidebar'
import { useAuthStore } from '../../stores/authStore'
import { supabase } from '../../lib/supabase'

// Page title map
const PAGE_TITLES: Record<string, string> = {
  '/': 'Tableau de bord',
  '/budget': 'Budget',
  '/prestataires': 'Prestataires',
  '/achats': 'Achats',
  '/planning': 'Planning',
  '/invites': 'Invités',
  '/plan-de-table': 'Plan de table',
  '/inspirations': 'Inspirations',
  '/recherche': 'Recherche',
  '/assistant': 'Assistant IA',
}

// Mobile bottom tab items (most used)
const MOBILE_TABS = [
  { label: 'Accueil', path: '/', icon: Home },
  { label: 'Budget', path: '/budget', icon: CreditCard },
  { label: 'Planning', path: '/planning', icon: Calendar },
  { label: 'Invités', path: '/invites', icon: UserCheck },
]

export default function Layout() {
  const location = useLocation()
  const { user } = useAuthStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [partnerOnline, setPartnerOnline] = useState(false)

  const pageTitle = PAGE_TITLES[location.pathname] ?? 'Mariage'

  // Online/offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Realtime presence: who else is connected
  useEffect(() => {
    if (!user) return

    const channel = supabase.channel('presence-global', {
      config: { presence: { key: user.id } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState()
        const others = Object.keys(state).filter((id) => id !== user.id)
        setPartnerOnline(others.length > 0)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: user.id, online_at: new Date().toISOString() })
        }
      })

    return () => {
      channel.unsubscribe()
    }
  }, [user])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const userDisplayName =
    user?.user_metadata?.full_name ??
    user?.email?.split('@')[0] ??
    'Utilisateur'

  return (
    <div className="flex h-screen bg-ecru overflow-hidden">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 shadow-sm shrink-0">
        {/* Logo area */}
        <div className="px-5 py-6 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-olive rounded-lg flex items-center justify-center shrink-0">
              <span className="text-white text-sm font-serif font-bold">M</span>
            </div>
            <div>
              <p className="font-serif font-semibold text-gray-900 text-sm leading-tight">
                La Dolce Vita
              </p>
              <p className="text-[11px] text-olive font-medium leading-tight">Notre Mariage</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <SidebarNav />

        {/* Footer: user + logout */}
        <div className="border-t border-gray-100 px-4 py-4">
          {/* Partner online indicator */}
          <div
            className={clsx(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs mb-3 transition-colors',
              partnerOnline
                ? 'bg-olive/10 text-olive'
                : 'bg-gray-50 text-gray-400'
            )}
          >
            <span
              className={clsx(
                'w-1.5 h-1.5 rounded-full',
                partnerOnline ? 'bg-olive animate-pulse' : 'bg-gray-300'
              )}
            />
            <span>
              {partnerOnline ? 'Partenaire en ligne' : 'Partenaire hors ligne'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-terracotta/20 rounded-full flex items-center justify-center shrink-0">
              <span className="text-terracotta text-xs font-semibold uppercase">
                {userDisplayName.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{userDisplayName}</p>
              <p className="text-[11px] text-gray-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Se déconnecter"
              className="p-1.5 text-gray-400 hover:text-terracotta hover:bg-terracotta/10 rounded-lg transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Mobile Drawer overlay ── */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ── Mobile Drawer ── */}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-xl flex flex-col transition-transform duration-300 ease-in-out lg:hidden',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Drawer header */}
        <div className="px-5 py-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-olive rounded-lg flex items-center justify-center shrink-0">
              <span className="text-white text-sm font-serif font-bold">M</span>
            </div>
            <div>
              <p className="font-serif font-semibold text-gray-900 text-sm leading-tight">
                La Dolce Vita
              </p>
              <p className="text-[11px] text-olive font-medium leading-tight">Notre Mariage</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mobile navigation */}
        <SidebarNav onNavigate={() => setMobileMenuOpen(false)} />

        {/* Mobile footer */}
        <div className="border-t border-gray-100 px-4 py-4">
          <div
            className={clsx(
              'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs mb-3 transition-colors',
              partnerOnline
                ? 'bg-olive/10 text-olive'
                : 'bg-gray-50 text-gray-400'
            )}
          >
            <span
              className={clsx(
                'w-1.5 h-1.5 rounded-full',
                partnerOnline ? 'bg-olive animate-pulse' : 'bg-gray-300'
              )}
            />
            <span>
              {partnerOnline ? 'Partenaire en ligne' : 'Partenaire hors ligne'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-terracotta/20 rounded-full flex items-center justify-center shrink-0">
              <span className="text-terracotta text-xs font-semibold uppercase">
                {userDisplayName.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{userDisplayName}</p>
              <p className="text-[11px] text-gray-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Se déconnecter"
              className="p-1.5 text-gray-400 hover:text-terracotta hover:bg-terracotta/10 rounded-lg transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-gray-100 shadow-sm flex items-center px-4 gap-3 shrink-0">
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 text-gray-500 hover:text-olive hover:bg-olive/10 rounded-lg transition-colors"
          >
            <Menu size={20} />
          </button>

          {/* Page title */}
          <h2 className="font-serif font-semibold text-gray-900 text-base flex-1 truncate">
            {pageTitle}
          </h2>

          {/* Right side indicators */}
          <div className="flex items-center gap-2">
            {/* Online/offline */}
            <div
              title={isOnline ? 'Connecté' : 'Hors ligne'}
              className={clsx(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors',
                isOnline
                  ? 'bg-olive/10 text-olive'
                  : 'bg-red-50 text-red-500'
              )}
            >
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span className="hidden sm:inline">
                {isOnline ? 'En ligne' : 'Hors ligne'}
              </span>
            </div>

            {/* Partner presence dot */}
            {partnerOnline && (
              <div
                title="Partenaire en ligne"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-terracotta/10 text-terracotta"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta animate-pulse" />
                <span className="hidden sm:inline">En ligne</span>
              </div>
            )}

            {/* Notifications placeholder */}
            <button className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              <Bell size={18} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-6">
            <Outlet />
          </div>
        </main>

        {/* ── Mobile bottom tab bar ── */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-100 shadow-lg z-30">
          <div className="flex">
            {MOBILE_TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <NavLink
                  key={tab.path}
                  to={tab.path}
                  end={tab.path === '/'}
                  className={({ isActive }) =>
                    clsx(
                      'flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors',
                      isActive
                        ? 'text-olive'
                        : 'text-gray-400 hover:text-gray-600'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={20}
                        className={clsx(
                          'transition-colors',
                          isActive ? 'text-olive' : 'text-gray-400'
                        )}
                      />
                      <span>{tab.label}</span>
                    </>
                  )}
                </NavLink>
              )
            })}

            {/* More button (opens drawer) */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-medium text-gray-400 hover:text-gray-600 transition-colors"
            >
              <Menu size={20} />
              <span>Plus</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  )
}
