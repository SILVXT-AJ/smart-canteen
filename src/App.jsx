import { useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import StatusBadge from './components/StatusBadge'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import Cart from './pages/Cart'
import Login from './pages/Login'
import Menu from './pages/Menu'
import MyOrders from './pages/MyOrders'
import Signup from './pages/Signup'
import AdminMenu from './pages/admin/AdminMenu'
import AdminOrders from './pages/admin/AdminOrders'

const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'completed', 'cancelled']

const ROUTE_LINKS = [
  { to: '/menu', label: 'Menu', role: 'Student' },
  { to: '/cart', label: 'Cart', role: 'Student' },
  { to: '/orders', label: 'My Orders', role: 'Student' },
  { to: '/login', label: 'Login', role: 'Auth' },
  { to: '/signup', label: 'Signup', role: 'Auth' },
  { to: '/admin/orders', label: 'Admin Orders', role: 'Admin' },
  { to: '/admin/menu', label: 'Admin Menu', role: 'Admin' },
]

function SetupOverview() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [sessionEmail, setSessionEmail] = useState('')
  const [profileRole, setProfileRole] = useState('')
  const [menuItems, setMenuItems] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [isBusy, setIsBusy] = useState(false)

  async function handleTestAuth(mode) {
    if (!supabase) return
    setIsBusy(true)
    setFeedback(null)

    try {
      const authResult =
        mode === 'signup'
          ? await supabase.auth.signUp({
              email,
              password,
              options: { data: { full_name: fullName } },
            })
          : await supabase.auth.signInWithPassword({ email, password })

      if (authResult.error) throw authResult.error

      const activeUser = authResult.data.user
      if (!activeUser) {
        setFeedback({
          tone: 'info',
          text: 'Check your email inbox to confirm your account before signing in.',
        })
        return
      }

      setSessionEmail(activeUser.email ?? email)

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', activeUser.id)
        .maybeSingle()

      if (profileError) throw profileError
      setProfileRole(profile?.role ?? 'pending confirmation')

      setFeedback({
        tone: 'success',
        text: `Authenticated as ${activeUser.email}. Profile role: ${profile?.role ?? 'not returned yet'}.`,
      })
    } catch (err) {
      setFeedback({ tone: 'error', text: err.message })
    } finally {
      setIsBusy(false)
    }
  }

  async function handleReadMenu() {
    if (!supabase) return
    setIsBusy(true)
    setFeedback(null)

    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name, category, price, is_available')
        .order('created_at', { ascending: true })

      if (error) throw error
      setMenuItems(data ?? [])
      setFeedback({
        tone: 'success',
        text: `Fetched ${data?.length ?? 0} menu item(s) from Supabase.`,
      })
    } catch (err) {
      setFeedback({ tone: 'error', text: err.message })
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="space-y-6">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm font-semibold text-white">
              SC
            </span>
            <span className="text-sm font-semibold tracking-tight text-stone-900">
              Smart Canteen
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              isSupabaseConfigured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSupabaseConfigured ? 'bg-emerald-600' : 'bg-amber-500'
              }`}
            />
            {isSupabaseConfigured ? 'Supabase Env Ready' : 'Awaiting .env Credentials'}
          </span>
        </header>

        {/* Hero summary */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <p className="text-xs font-medium tracking-wider text-emerald-700 uppercase">
            Initial Setup Foundation · Sessions 1 &amp; 2
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            Calm, mobile-first canteen ordering starts here.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-stone-600">
            React, Vite, Tailwind CSS, React Router, and the Supabase client are wired up
            with the schema, Row Level Security policies, and placeholder routes ready for
            feature sessions.
          </p>
        </section>

        {/* Two-column verification cards */}
        <section className="grid gap-6 sm:grid-cols-2">
          {/* Supabase verification */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-stone-900">
              Supabase Connection Check
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Verify signup trigger (<code className="text-stone-700">role = student</code>)
              and authenticated reads on <code className="text-stone-700">menu_items</code>.
            </p>

            {!isSupabaseConfigured ? (
              <ol className="mt-4 space-y-2 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 text-xs text-stone-700">
                <li>1. Copy <code className="font-medium">.env.example</code> to <code className="font-medium">.env</code> and add your Supabase URL + anon key.</li>
                <li>2. Run <code className="font-medium">supabase/schema.sql</code> and <code className="font-medium">supabase/seed.sql</code> in the SQL Editor.</li>
                <li>3. Restart <code className="font-medium">npm run dev</code> and test signup + menu read here.</li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name (for test signup)"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isBusy || !email || !password}
                    onClick={() => handleTestAuth('signup')}
                    className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Test Signup
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || !email || !password}
                    onClick={() => handleTestAuth('signin')}
                    className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleReadMenu}
                    className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Read Menu
                  </button>
                </div>

                {sessionEmail && (
                  <p className="text-xs text-stone-600">
                    Signed in: <span className="font-medium text-stone-900">{sessionEmail}</span> · Role:{' '}
                    <span className="font-medium text-emerald-700">{profileRole}</span>
                  </p>
                )}

                {feedback && (
                  <p
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      feedback.tone === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : feedback.tone === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-stone-50 text-stone-700'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                {menuItems.length > 0 && (
                  <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-[#FAF8F5]">
                    {menuItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-stone-800">{item.name}</span>
                        <span className="text-stone-600">₹{Number(item.price).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Design system tokens */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-semibold text-stone-900">
              Design System Tokens
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-500">
              Warm <code className="text-stone-700">#FAF8F5</code> canvas, Inter type,
              stone borders, emerald primary accent, and semantic order states.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <p className="text-[11px] font-medium tracking-wider text-stone-500 uppercase">
                  Order Status Pills
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ORDER_STATUSES.map((status) => (
                    <StatusBadge key={status} status={status} />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium tracking-wider text-stone-500 uppercase">
                  Core Palette
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-2.5">
                    <span className="block font-medium text-stone-800">Canvas</span>
                    <span className="text-stone-500">#FAF8F5</span>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-2.5">
                    <span className="block font-medium text-stone-800">Surface</span>
                    <span className="text-stone-500">#FFFFFF</span>
                  </div>
                  <div className="rounded-xl border border-emerald-700 bg-emerald-600 p-2.5 text-white">
                    <span className="block font-medium">Accent</span>
                    <span className="text-emerald-100">Emerald</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Placeholder routes */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-stone-900">
              Scaffolded Route Placeholders
            </h2>
            <span className="text-xs text-stone-500">PRD Section 5.6</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {ROUTE_LINKS.map((route) => (
              <Link
                key={route.to}
                to={route.to}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
              >
                <span>{route.label}</span>
                <span className="text-[10px] text-stone-400">{route.role}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<SetupOverview />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/menu" element={<Menu />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/orders" element={<MyOrders />} />
      <Route path="/admin/orders" element={<AdminOrders />} />
      <Route path="/admin/menu" element={<AdminMenu />} />
    </Routes>
  )
}
