import { cn } from '../../lib/utils'

export interface CardProps {
  title?: string
  description?: string
  children?: React.ReactNode
  className?: string
  /** Extra classes on the content area (below the optional header) */
  bodyClassName?: string
  /** Rendered in the top-right corner of the header */
  actions?: React.ReactNode
  /** Makes the card take full height of its container */
  fullHeight?: boolean
  onClick?: () => void
}

export function Card({
  title,
  description,
  children,
  className,
  bodyClassName,
  actions,
  fullHeight = false,
  onClick,
}: CardProps) {
  const hasHeader = title || description || actions

  return (
    <div
      className={cn(
        'rounded-xl bg-white shadow-sm ring-1 ring-stone-200/60',
        fullHeight && 'flex flex-col h-full',
        onClick && 'cursor-pointer hover:ring-terracotta/40 transition-shadow hover:shadow-md',
        className,
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      {hasHeader && (
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-5 py-4 shrink-0">
          <div className="min-w-0">
            {title && (
              <h3 className="truncate text-sm font-semibold text-stone-900">
                {title}
              </h3>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-stone-500">{description}</p>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}

      <div className={cn('px-5 py-4', fullHeight && 'flex-1 overflow-auto', bodyClassName)}>
        {children}
      </div>
    </div>
  )
}
