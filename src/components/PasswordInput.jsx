import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '../lib/utils'
import { Input } from './ui/input'

/**
 * Accessible password input with an inline 44px-compliant visibility toggle.
 */
export const PasswordInput = forwardRef(function PasswordInput(
  { className, disabled, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative flex items-center">
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        disabled={disabled}
        className={cn('pr-12', className)}
        {...props}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-0.5 inline-flex size-10 cursor-pointer items-center justify-center rounded-xl text-flame/70 transition-colors duration-150 hover:bg-brioche hover:text-flame disabled:cursor-not-allowed disabled:opacity-50"
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  )
})
