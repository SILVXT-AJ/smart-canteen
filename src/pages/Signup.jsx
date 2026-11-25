import { useId, useState } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import BrandMark from '../components/BrandMark'
import { PasswordInput } from '../components/PasswordInput'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { useAuth } from '../context/auth-context'
import { getFriendlyAuthError } from '../lib/errors'

export default function Signup() {
  const navigate = useNavigate()
  const { isAuthenticated, loading: authLoading, signUp } = useAuth()

  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [needsEmailCheck, setNeedsEmailCheck] = useState(false)

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      setError('Enter your full name.')
      return
    }
    if (!trimmedEmail) {
      setError('Enter your email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const data = await signUp({
        email: trimmedEmail,
        password,
        fullName: trimmedName,
      })

      if (data?.session) {
        navigate('/', { replace: true })
      } else {
        setNeedsEmailCheck(true)
      }
    } catch (err) {
      setError(getFriendlyAuthError(err, 'Could not create your account. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-brioche px-4 py-10 text-flame">
      <div className="flex w-full max-w-md flex-col gap-6">
        <BrandMark className="mx-auto px-2" />

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Create account</CardTitle>
            <CardDescription className="text-flame/65">
              Sign up as a student to browse dishes and place canteen orders.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {needsEmailCheck ? (
              <div className="flex flex-col gap-4">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-flame/15 bg-brioche px-3.5 py-3 text-sm text-flame"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
                  <span>
                    Account created. Check your email inbox to confirm your address, then log in.
                  </span>
                </div>
                <Link
                  to="/login"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-heat px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-heat-hover"
                >
                  Go to Log in
                </Link>
              </div>
            ) : (
              <>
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
                    <label htmlFor={nameId} className="text-sm font-medium text-flame">
                      Full name
                    </label>
                    <Input
                      id={nameId}
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Sharma"
                      disabled={submitting}
                      required
                    />
                  </div>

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
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={passwordId} className="text-sm font-medium text-flame">
                      Password
                    </label>
                    <PasswordInput
                      id={passwordId}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      disabled={submitting}
                      required
                    />
                  </div>

                  <Button type="submit" disabled={submitting} className="mt-1 w-full">
                    {submitting ? 'Creating account...' : 'Create account'}
                  </Button>
                </form>

                <p className="mt-5 text-center text-sm text-flame/65">
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center font-medium text-heat hover:underline"
                  >
                    Log in
                  </Link>
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
