import {
  ClipboardList,
  ListOrdered,
  LogIn,
  LogOut,
  ShoppingBag,
  SlidersHorizontal,
  UtensilsCrossed,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../lib/utils'
import BrandMark from './BrandMark'

const NAV_ITEMS = [
  { to: '/', label: 'Menu', icon: UtensilsCrossed, end: true },
  { to: '/cart', label: 'Cart', icon: ShoppingBag, showBadge: true },
  { to: '/orders', label: 'My Orders', icon: ClipboardList },
]

const ADMIN_ITEMS = [
  { to: '/admin/orders', label: 'Orders Queue', icon: ListOrdered },
  { to: '/admin/menu', label: 'Manage Menu', icon: SlidersHorizontal },
]

/**
 * Fixed 240px desktop left sidebar for student and staff navigation.
 */
export default function Sidebar({
  cartCount = 0,
  isAuthenticated = false,
  isAdmin = false,
  onSignOut,
  onNavigateLogin,
}) {
  return (
    <aside
      aria-label="Primary navigation"
      className="hidden w-[240px] shrink-0 flex-col justify-between border-r border-flame/10 bg-surface px-4 py-6 lg:flex"
    >
      <div className="flex flex-col gap-8">
        <BrandMark className="px-2 hover:bg-brioche/70" />

        <nav className="flex flex-col gap-1.5" aria-label="Student sections">
          {NAV_ITEMS.map(({ to, label, icon: Icon, showBadge, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-heat text-white'
                    : 'text-flame hover:bg-brioche',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  {showBadge && cartCount > 0 && (
                    <span
                      aria-label={`${cartCount} items in cart`}
                      className={cn(
                        'inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums transition-colors duration-150',
                        isActive
                          ? 'bg-surface text-heat'
                          : 'bg-heat text-white',
                      )}
                    >
                      {cartCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {isAdmin && (
          <div className="flex flex-col gap-2 border-t border-flame/10 pt-5">
            <p className="px-3.5 text-xs font-medium text-flame/65">
              Staff tools
            </p>
            <nav className="flex flex-col gap-1.5" aria-label="Admin sections">
              {ADMIN_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150',
                      isActive
                        ? 'bg-heat text-white'
                        : 'text-flame hover:bg-brioche',
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </div>

      <div className="border-t border-flame/10 pt-4">
        {isAuthenticated ? (
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-flame transition-colors duration-150 hover:bg-heat-tint hover:text-heat"
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            <span>Log out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNavigateLogin}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-flame transition-colors duration-150 hover:bg-brioche"
          >
            <LogIn className="size-4 shrink-0" aria-hidden="true" />
            <span>Sign in</span>
          </button>
        )}
      </div>
    </aside>
  )
}
