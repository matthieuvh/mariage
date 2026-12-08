import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface LoadingSpinnerProps {
  /** Optional label shown below the spinner */
  text?: string
  /** Spinner icon size in px (default: 32) */
  size?: number
  className?: string
  /** Whether to take the full available height and center vertically */
  fullPage?: boolean
}

export function LoadingSpinner({
  text,
  size = 32,
  className,
  fullPage = false,
}: LoadingSpinnerProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3',
        fullPage && 'min-h-screen',
        className,
      )}
      role="status"
      aria-label={text ?? 'Chargement…'}
    >
      <Loader2
        size={size}
        className="animate-spin text-terracotta"
        aria-hidden="true"
      />
      {text && <p className="text-sm text-stone-500">{text}</p>}
    </div>
  )
}
