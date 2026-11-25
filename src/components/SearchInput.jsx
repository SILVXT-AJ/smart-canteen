import { useId } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '../lib/utils'
import { Input } from './ui/input'

/**
 * Accessible search field for filtering menu items by name.
 */
export default function SearchInput({
  value,
  onChange,
  placeholder = 'Search menu items...',
  label = 'Search menu items',
  className,
}) {
  const inputId = useId()

  return (
    <div className={cn('relative flex items-center', className)}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 size-4 text-flame/60"
        aria-hidden="true"
      />
      <Input
        id={inputId}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn('pl-10', value ? 'pr-11' : 'pr-3.5')}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-0.5 inline-flex size-10 cursor-pointer items-center justify-center rounded-xl text-flame/65 transition-colors duration-150 hover:bg-brioche hover:text-flame"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
