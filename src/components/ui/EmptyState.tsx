import { cn } from '../../lib/utils'
import { Button } from './Button'
import type { ButtonVariant } from './Button'

export interface EmptyStateAction {
  label: string
  onClick: () => void
  variant?: ButtonVariant
  icon?: React.ReactNode
}

export interface EmptyStateProps {
  /** Lucide icon element, e.g. `<PackageOpen size={40} />` */
  icon?: React.ReactNode
  title: string
  description?: string
  action?: EmptyStateAction
  className?: string
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-xl',
        'border-2 border-dashed border-stone-200 bg-stone-50/50',
        'px-8 py-16 text-center',
        className,
      )}
    >
      {icon && (
        <span className="text-stone-300" aria-hidden="true">
          {icon}
        </span>
      )}

      <div className="max-w-xs">
        <p className="text-sm font-medium text-stone-700">{title}</p>
        {description && (
          <p className="mt-1 text-xs text-stone-500">{description}</p>
        )}
      </div>

      {action && (
        <Button
          variant={action.variant ?? 'primary'}
          size="sm"
          onClick={action.onClick}
          leftIcon={action.icon}
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}
