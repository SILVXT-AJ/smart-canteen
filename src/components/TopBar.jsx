import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandMark from './BrandMark'

/**
 * Responsive top bar:
 * - Mobile (<1024px): sticky bar with Smart Canteen logo and Cart badge action.
 * - Desktop (>=1024px): page title, optional search slot, and user initial avatar.
 */
export default function TopBar({
  title,
  searchSlot,
  cartCount = 0,
  userInitial = 'S',
  userLabel = 'Student account',
}) {
  return (
    <>
      {/* Mobile sticky top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-flame/10 bg-surface px-4 py-2.5 lg:hidden">
        <BrandMark compact className="pr-2" />

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            aria-label={cartCount > 0 ? `Cart with ${cartCount} items` : 'Cart'}
            className="relative inline-flex size-11 items-center justify-center rounded-xl border border-flame/10 bg-brioche text-flame transition-colors duration-150 hover:bg-orange-tint"
          >
            <ShoppingBag className="size-5" aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-heat px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums">
                {cartCount}
              </span>
            )}
          </Link>

          <span
            aria-label={userLabel}
            title={userLabel}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-flame/15 bg-brioche text-sm font-semibold text-flame"
          >
            {userInitial}
          </span>
        </div>
      </header>

      {/* Desktop top bar & mobile page title header */}
      <div className="border-b border-flame/10 bg-brioche px-4 pt-5 pb-4 sm:px-6 lg:px-8 lg:pt-7 lg:pb-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-2xl font-semibold tracking-tight text-flame">
            {title}
          </h1>

          <div className="flex items-center gap-3 lg:justify-end">
            {searchSlot ? (
              <div className="w-full lg:w-72">{searchSlot}</div>
            ) : null}

            <span
              aria-label={userLabel}
              title={userLabel}
              className="hidden size-11 shrink-0 items-center justify-center rounded-full border border-flame/15 bg-surface text-sm font-semibold text-flame lg:inline-flex"
            >
              {userInitial}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
