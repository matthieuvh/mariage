import { cn } from '../../lib/utils'
import type {
  BudgetStatus,
  VendorStatus,
  TaskStatus,
  TaskPriority,
  GuestRsvp,
  ShoppingStatus,
} from '../../types'

// ─── Generic variants ─────────────────────────────────────────────────────────

const genericVariants = {
  success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  error: 'bg-red-100 text-red-700 border-red-200',
  info: 'bg-blue-100 text-blue-800 border-blue-200',
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  // Brand colours
  terracotta: 'bg-terracotta/10 text-terracotta border-terracotta/20',
  olive: 'bg-olive/10 text-olive border-olive/20',
  citron: 'bg-citron/20 text-stone-700 border-citron/30',
} as const

export type BadgeVariant = keyof typeof genericVariants

// ─── Domain-status helpers ────────────────────────────────────────────────────

function budgetStatusVariant(status: BudgetStatus): BadgeVariant {
  const map: Record<BudgetStatus, BadgeVariant> = {
    draft: 'neutral',
    quoted: 'info',
    booked: 'warning',
    paid: 'success',
  }
  return map[status] ?? 'neutral'
}

function vendorStatusVariant(status: VendorStatus): BadgeVariant {
  const map: Record<VendorStatus, BadgeVariant> = {
    to_contact: 'neutral',
    contacted: 'info',
    quote_received: 'citron',
    shortlist: 'warning',
    booked: 'terracotta',
    declined: 'error',
  }
  return map[status] ?? 'neutral'
}

function taskStatusVariant(status: TaskStatus): BadgeVariant {
  const map: Record<TaskStatus, BadgeVariant> = {
    todo: 'neutral',
    in_progress: 'info',
    done: 'success',
    cancelled: 'error',
  }
  return map[status] ?? 'neutral'
}

function taskPriorityVariant(priority: TaskPriority): BadgeVariant {
  const map: Record<TaskPriority, BadgeVariant> = {
    low: 'neutral',
    medium: 'info',
    high: 'warning',
    urgent: 'error',
  }
  return map[priority] ?? 'neutral'
}

function guestRsvpVariant(status: GuestRsvp): BadgeVariant {
  const map: Record<GuestRsvp, BadgeVariant> = {
    pending: 'neutral',
    confirmed: 'success',
    declined: 'error',
    maybe: 'warning',
  }
  return map[status] ?? 'neutral'
}

function shoppingStatusVariant(status: ShoppingStatus): BadgeVariant {
  const map: Record<ShoppingStatus, BadgeVariant> = {
    planned: 'neutral',
    ordered: 'info',
    received: 'success',
    cancelled: 'error',
  }
  return map[status] ?? 'neutral'
}

export {
  budgetStatusVariant,
  vendorStatusVariant,
  taskStatusVariant,
  taskPriorityVariant,
  guestRsvpVariant,
  shoppingStatusVariant,
}

// ─── Size ─────────────────────────────────────────────────────────────────────

const sizeStyles = {
  sm: 'text-[10px] px-1.5 py-0.5',
  md: 'text-xs px-2 py-0.5',
  lg: 'text-sm px-2.5 py-1',
} as const

type BadgeSize = keyof typeof sizeStyles

// ─── Props ────────────────────────────────────────────────────────────────────

export interface BadgeProps {
  variant?: BadgeVariant
  size?: BadgeSize
  className?: string
  children: React.ReactNode
  /** Render a small coloured dot before the label */
  dot?: boolean
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Badge({
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border font-medium',
        genericVariants[variant],
        sizeStyles[size],
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            'inline-block size-1.5 rounded-full',
            // Match the text colour for the dot
            variant === 'success' && 'bg-emerald-600',
            variant === 'warning' && 'bg-amber-500',
            variant === 'error' && 'bg-red-500',
            variant === 'info' && 'bg-blue-500',
            variant === 'neutral' && 'bg-stone-400',
            variant === 'terracotta' && 'bg-terracotta',
            variant === 'olive' && 'bg-olive',
            variant === 'citron' && 'bg-citron',
          )}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
