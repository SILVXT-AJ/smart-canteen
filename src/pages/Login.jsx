import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import BrandMark from '../components/BrandMark'
import { PasswordInput } from '../components/PasswordInput'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { useAuth } from '../context/auth-context'
import { getFriendlyAuthError } from '../lib/errors'

export default function Login() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading, signIn, signInAsGuest } = useAuth()

  const emailId = useId()
  const passwordId = useId()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submittingMode, setSubmittingMode] = useState(null)
  const [error, setError] = useState('')
  const submitting = submittingMode !== null

  if (!authLoading && isAuthenticated) {
    return <Navigate to={user?.role === 'admin' ? '/admin/orders' : '/'} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Enter your email and password.')
      return
    }

    setSubmittingMode('login')
    setError('')

    try {
      const data = await signIn(trimmedEmail, password)
      const dest = data?.user?.role === 'admin' ? '/admin/orders' : '/'
      navigate(dest, { replace: true })
    } catch (err) {
      setError(getFriendlyAuthError(err, 'Could not log in. Please try again.'))
    } finally {
      setSubmittingMode(null)
    }
  }

  async function handleGuestSignIn() {
    if (submitting) return

    setSubmittingMode('guest')
    setError('')

    try {
      await signInAsGuest()
      navigate('/', { replace: true })
    } catch (err) {
      setError(getFriendlyAuthError(err, 'Could not start a guest session. Please try again.'))
    } finally {
      setSubmittingMode(null)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brioche px-4 py-10 text-flame">
      <div className="flex w-full max-w-md flex-col gap-6">
        <BrandMark className="mx-auto px-2" />

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Log in</CardTitle>
            <CardDescription className="text-flame/65">
              Sign in with your student account to browse the menu and order.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-heat/25 bg-heat-tint px-3.5 py-3 text-sm text-flame"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label htmlFor={emailId} className="text-sm font-medium text-flame">
                  Email
                </label>
                <Input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  disabled={submitting}
                  aria-invalid={Boolean(error)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor={passwordId} className="text-sm font-medium text-flame">
                  Password
                </label>
                <PasswordInput
                  id={passwordId}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={submitting}
                  aria-invalid={Boolean(error)}
                  required
                />
              </div>

              <Button type="submit" disabled={submitting} className="mt-1 w-full">
                {submittingMode === 'login' ? 'Logging in...' : 'Log in'}
              </Button>
            </form>

            <div className="mt-4 flex items-center gap-3 text-xs text-flame/50">
              <span className="h-px flex-1 bg-flame/10" aria-hidden="true" />
              <span>or</span>
              <span className="h-px flex-1 bg-flame/10" aria-hidden="true" />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGuestSignIn}
              disabled={submitting}
              className="mt-4 w-full"
            >
              {submittingMode === 'guest' ? 'Continuing as guest...' : 'Continue as guest'}
            </Button>

            <p className="mt-2 text-center text-xs text-flame/65">
              Temporary 2-hour session. Logging out ends access to guest orders.
            </p>

            <p className="mt-5 text-center text-sm text-flame/65">
              New student?{' '}
              <Link
                to="/signup"
                className="inline-flex min-h-11 items-center font-medium text-heat hover:underline"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
