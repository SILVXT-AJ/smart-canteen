import {
  ClipboardList,
  ListOrdered,
  ShoppingBag,
  SlidersHorizontal,
  UtensilsCrossed,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../lib/utils'

const MOBILE_TABS = [
  { to: '/', label: 'Menu', icon: UtensilsCrossed, end: true },
  { to: '/cart', label: 'Cart', icon: ShoppingBag, showBadge: true },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
]

const ADMIN_TABS = [
  { to: '/admin/orders', label: 'Queue', icon: ListOrdered },
  { to: '/admin/menu', label: 'Dishes', icon: SlidersHorizontal },
]

/**
 * Fixed mobile bottom navigation (hidden on desktop >= 1024px).
 */
export default function BottomNav({ cartCount = 0, isAdmin = false }) {
  const tabs = isAdmin ? [...MOBILE_TABS, ...ADMIN_TABS] : MOBILE_TABS

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-flame/10 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div
        className={cn(
          'mx-auto grid max-w-md gap-1 px-2 py-1.5',
          isAdmin ? 'grid-cols-5' : 'grid-cols-3',
        )}
      >
        {tabs.map(({ to, label, icon: Icon, showBadge, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium transition-colors duration-150',
                isActive
                  ? 'bg-heat-tint text-heat font-semibold'
                  : 'text-flame/70 hover:bg-brioche hover:text-flame',
              )
            }
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon className="size-5" aria-hidden="true" />
              {showBadge && cartCount > 0 && (
                <span
                  aria-label={`${cartCount} items in cart`}
                  className="absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-heat px-1 py-0.5 text-[10px] leading-none font-semibold text-white tabular-nums"
                >
                  {cartCount}
                </span>
              )}
            </span>
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
