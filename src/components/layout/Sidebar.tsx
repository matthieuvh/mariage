import { NavLink } from 'react-router-dom'
import {
  Home,
  CreditCard,
  Users,
  ShoppingCart,
  Calendar,
  UserCheck,
  LayoutGrid,
  Image,
  Search,
  Sparkles,
} from 'lucide-react'
import { clsx } from 'clsx'

export interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ size?: number; className?: string }>
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Tableau de bord', path: '/', icon: Home },
  { label: 'Budget', path: '/budget', icon: CreditCard },
  { label: 'Prestataires', path: '/prestataires', icon: Users },
  { label: 'Achats', path: '/achats', icon: ShoppingCart },
  { label: 'Planning', path: '/planning', icon: Calendar },
  { label: 'Invités', path: '/invites', icon: UserCheck },
  { label: 'Plan de table', path: '/plan-de-table', icon: LayoutGrid },
  { label: 'Inspirations', path: '/inspirations', icon: Image },
  { label: 'Recherche', path: '/recherche', icon: Search },
  { label: 'Assistant IA', path: '/assistant', icon: Sparkles },
]

interface SidebarNavProps {
  onNavigate?: () => void
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  return (
    <nav className="flex-1 overflow-y-auto py-4 px-2">
      <ul className="space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                    isActive
                      ? 'bg-olive text-white shadow-sm'
                      : 'text-gray-600 hover:bg-olive/10 hover:text-olive'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={18}
                      className={clsx(
                        'shrink-0 transition-colors',
                        isActive ? 'text-white' : 'text-gray-400 group-hover:text-olive'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.path === '/assistant' && (
                      <span
                        className={clsx(
                          'ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full',
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-citron/20 text-citron-600'
                        )}
                      >
                        IA
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
