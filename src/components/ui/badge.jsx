import { cn } from '../../lib/utils'

const BADGE_VARIANTS = {
  default: 'bg-heat text-white border-transparent',
  mustard: 'bg-mustard text-flame border-transparent',
  orange: 'bg-orange text-flame border-transparent',
  outline: 'bg-brioche text-flame border-flame/15',
}

export function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-150',
        BADGE_VARIANTS[variant] ?? BADGE_VARIANTS.default,
        className,
      )}
      {...props}
    />
  )
}
