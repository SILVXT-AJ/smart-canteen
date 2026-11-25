import {
  Coffee,
  Cookie,
  CupSoda,
  IceCreamCone,
  LayoutGrid,
  Sandwich,
  Soup,
  Utensils,
} from 'lucide-react'
import { cn } from '../lib/utils'

const CATEGORY_ICON_MAP = {
  all: LayoutGrid,
  breakfast: Coffee,
  beverages: CupSoda,
  drinks: CupSoda,
  snacks: Cookie,
  sandwiches: Sandwich,
  lunch: Soup,
  meals: Soup,
  desserts: IceCreamCone,
  sweets: IceCreamCone,
}

function getCategoryIcon(category) {
  const key = category.trim().toLowerCase()
  return CATEGORY_ICON_MAP[key] ?? Utensils
}

/**
 * Horizontally scrollable category filter chips with lucide icons.
 */
export default function CategoryChips({
  categories = [],
  activeCategory = 'All',
  onSelect,
}) {
  const allCategories = ['All', ...categories]

  return (
    <div
      role="tablist"
      aria-label="Menu categories"
      className="flex items-center gap-2 overflow-x-auto pb-1"
    >
      {allCategories.map((category) => {
        const Icon = getCategoryIcon(category)
        const isActive = activeCategory === category

        return (
          <button
            key={category}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(category)}
            className={cn(
              'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition-colors duration-150',
              isActive
                ? 'border-mustard bg-mustard text-flame font-semibold'
                : 'border-flame/10 bg-surface text-flame hover:bg-orange-tint',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{category}</span>
          </button>
        )
      })}
    </div>
  )
}
