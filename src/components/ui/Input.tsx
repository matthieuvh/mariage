import { forwardRef, useId } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string
  error?: string
  helperText?: string
  /** Node rendered inside the left edge of the input */
  leftIcon?: React.ReactNode
  /** Node rendered inside the right edge of the input */
  rightIcon?: React.ReactNode
  /** Wraps the whole field (label + input + error) */
  wrapperClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      className,
      wrapperClassName,
      id: idProp,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId()
    const id = idProp ?? generatedId

    return (
      <div className={cn('flex flex-col gap-1', wrapperClassName)}>
        {label && (
          <label
            htmlFor={id}
            className="text-sm font-medium text-stone-700"
          >
            {label}
            {props.required && (
              <span className="ml-1 text-terracotta" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 flex items-center text-stone-400">
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={id}
            className={cn(
              'w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900',
              'placeholder:text-stone-400',
              'transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-terracotta focus:border-transparent',
              'disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-400',
              error
                ? 'border-red-400 focus:ring-red-400'
                : 'border-stone-300',
              leftIcon ? 'pl-9' : '',
              rightIcon ? 'pr-9' : '',
              className,
            )}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={
              error ? `${id}-error` : helperText ? `${id}-helper` : undefined
            }
            {...props}
          />

          {rightIcon && (
            <span className="pointer-events-none absolute right-3 flex items-center text-stone-400">
              {rightIcon}
            </span>
          )}
        </div>

        {error && (
          <p id={`${id}-error`} role="alert" className="text-xs text-red-500">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={`${id}-helper`} className="text-xs text-stone-500">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

Input.displayName = 'Input'
