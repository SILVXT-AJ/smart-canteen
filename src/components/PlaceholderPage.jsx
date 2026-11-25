import { Link } from 'react-router-dom'

/**
 * Minimal placeholder screen for upcoming session routes.
 */
export default function PlaceholderPage({ title, sessionLabel, description }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-medium tracking-wider text-emerald-700 uppercase">
          {sessionLabel}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          {description}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
          >
            Back to Setup Overview
          </Link>
        </div>
      </div>
    </main>
  )
}
