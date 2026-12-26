import { type FormEvent, useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { type AuthUser, loginUser, registerUser } from '../api/auth'
import { extractApiErrorMessage } from '../api/client'
import { BrandMark } from './BrandMark'
import { StatusBanner } from './StatusBanner'

type AuthMode = 'login' | 'register'

interface AuthViewProps {
  onAuthenticated: (user: AuthUser) => void
  initialNotice?: string
  onClearNotice?: () => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Bespoke abstract cloud-network sculpture built with lightweight SVG geometry.
 * Positioned purely behind the wordmark and headline on the midnight canvas.
 */
function CloudNetworkSculpture() {
  return (
    <svg
      className="auth-stage__sculpture"
      viewBox="0 0 800 960"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nxOrbitIce" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8DCBFF" stopOpacity="0.6" />
          <stop offset="48%" stopColor="#315CFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="nxOrbitCobalt" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8DCBFF" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#315CFF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0B1020" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="nxCoreHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8DCBFF" stopOpacity="0.95" />
          <stop offset="28%" stopColor="#315CFF" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#315CFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="nxSoftNode" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8DCBFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#315CFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Primary orbital sphere centered in upper-right quadrant */}
      <g transform="translate(465 385)">
        {/* Outer precision measurement ring */}
        <circle r="315" stroke="rgba(141, 203, 255, 0.08)" strokeWidth="1" />
        <g className="sculpture-orbit-spin">
          <circle
            r="272"
            stroke="url(#nxOrbitIce)"
            strokeWidth="1.2"
            strokeDasharray="160 110 24 90"
          />
        </g>

        {/* Sculpted tilted orbital planes */}
        <g transform="rotate(-24)">
          <ellipse rx="328" ry="126" stroke="url(#nxOrbitIce)" strokeWidth="1.15" />
          <ellipse rx="246" ry="92" stroke="rgba(141, 203, 255, 0.16)" strokeWidth="1" />
        </g>
        <g transform="rotate(32)">
          <ellipse rx="290" ry="110" stroke="url(#nxOrbitCobalt)" strokeWidth="1.15" />
          <ellipse rx="196" ry="74" stroke="rgba(255, 255, 255, 0.09)" strokeWidth="1" />
        </g>
        <g transform="rotate(78)">
          <ellipse rx="248" ry="88" stroke="rgba(141, 203, 255, 0.12)" strokeWidth="1" />
        </g>

        {/* Luminous core lattice */}
        <circle r="118" stroke="rgba(49, 92, 255, 0.28)" strokeWidth="1" />
        <circle r="68" fill="url(#nxCoreHalo)" opacity="0.58" />
        <circle r="18" stroke="#8DCBFF" strokeWidth="1.1" strokeOpacity="0.55" />
        <circle cx="0" cy="0" r="4.2" fill="#FFFFFF" />
      </g>

      {/* Network vectors linking orbital nodes */}
      <path
        d="M170 250 L318 334 L465 385 L645 270 L712 430 L578 552 L465 385 L298 518 L170 250"
        stroke="rgba(141, 203, 255, 0.18)"
        strokeWidth="1"
      />
      <path
        d="M318 334 Q 420 210 645 270"
        stroke="url(#nxOrbitIce)"
        strokeWidth="1.1"
        strokeDasharray="3 6"
      />
      <path
        d="M298 518 Q 440 605 578 552"
        stroke="rgba(49, 92, 255, 0.32)"
        strokeWidth="1.1"
      />

      {/* Luminous connected nodes */}
      <g className="sculpture-node-glow">
        <circle cx="645" cy="270" r="24" fill="url(#nxSoftNode)" />
        <circle cx="318" cy="334" r="20" fill="url(#nxSoftNode)" />
        <circle cx="578" cy="552" r="22" fill="url(#nxSoftNode)" />
        <circle cx="298" cy="518" r="16" fill="url(#nxSoftNode)" />
      </g>

      <circle cx="645" cy="270" r="4" fill="#8DCBFF" />
      <circle cx="318" cy="334" r="3.5" fill="#8DCBFF" />
      <circle cx="578" cy="552" r="3.5" fill="#315CFF" stroke="#8DCBFF" strokeWidth="1.2" />
      <circle cx="298" cy="518" r="3" fill="#FFFFFF" fillOpacity="0.88" />
      <circle cx="170" cy="250" r="2.6" fill="#8DCBFF" fillOpacity="0.7" />
      <circle cx="712" cy="430" r="2.6" fill="#8DCBFF" fillOpacity="0.65" />
    </svg>
  )
}

export function AuthView({
  onAuthenticated,
  initialNotice = '',
  onClearNotice,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [invalidField, setInvalidField] = useState<'name' | 'email' | 'password' | null>(null)

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setError('')
    setInvalidField(null)
    setShowPassword(false)
    onClearNotice?.()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setInvalidField(null)

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).')
      setInvalidField('name')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      setInvalidField('email')
      return
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.')
      setInvalidField('password')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      setInvalidField('password')
      return
    }

    setSubmitting(true)
    try {
      const response =
        mode === 'login'
          ? await loginUser(trimmedEmail, password)
          : await registerUser(trimmedName, trimmedEmail, password)
      onAuthenticated(response.user)
    } catch (err) {
      setError(
        extractApiErrorMessage(
          err,
          mode === 'login'
            ? 'Could not sign in. Please verify your credentials.'
            : 'Could not create your account. Please try again.'
        )
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-stage" aria-label="NEXOPS Lite overview">
        <div className="auth-stage__glow" aria-hidden="true" />
        <CloudNetworkSculpture />

        <div className="auth-stage__brand">
          <BrandMark tone="dark" />
        </div>

        <div className="auth-stage__copy">
          <p className="auth-stage__eyebrow">Incident Operations Console</p>
          <h1 className="auth-stage__headline">Cloud operations, in focus.</h1>
          <p className="auth-stage__summary">
            Track live incidents, prioritize severity, and move every response cleanly from open to
            resolved.
          </p>
          <div className="auth-stage__caption">
            <span>
              <i aria-hidden="true" />
              Structured triage
            </span>
            <span>
              <i aria-hidden="true" />
              MongoDB persistence
            </span>
          </div>
        </div>
      </aside>

      <main className="auth-surface" aria-label="Account access">
        <div className="auth-form-container">
          <div className="auth-form__header" key={mode}>
            <p className="auth-form__kicker">
              {mode === 'login' ? 'Operator Access' : 'New Operator'}
            </p>
            <h2 className="auth-form__title">
              {mode === 'login' ? 'Sign in to NEXOPS' : 'Create an account'}
            </h2>
            <p className="auth-form__subtitle">
              {mode === 'login'
                ? 'Enter your workspace credentials to access the console.'
                : 'Register an operator account backed by the API.'}
            </p>
          </div>

          <form
            className="auth-form"
            onSubmit={handleSubmit}
            aria-busy={submitting}
            noValidate
          >
            {!error && initialNotice && (
              <StatusBanner
                variant="neutral"
                message={initialNotice}
                onDismiss={onClearNotice}
              />
            )}
            {error && (
              <StatusBanner
                variant="error"
                message={error}
                onDismiss={() => {
                  setError('')
                  setInvalidField(null)
                }}
              />
            )}

            {mode === 'register' && (
              <label className="field">
                <span className="field__label">Full name</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  className="input input--lg"
                  placeholder="Alex Morgan"
                  disabled={submitting}
                  aria-invalid={invalidField === 'name'}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    if (error) setError('')
                    if (invalidField === 'name') setInvalidField(null)
                  }}
                  required
                />
              </label>
            )}

            <label className="field">
              <span className="field__label">Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                className="input input--lg"
                placeholder="operator@company.com"
                disabled={submitting}
                aria-invalid={invalidField === 'email'}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                  if (invalidField === 'email') setInvalidField(null)
                }}
                required
              />
            </label>

            <label className="field">
              <span className="field__label">Password</span>
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="input input--lg"
                  placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                  disabled={submitting}
                  aria-invalid={invalidField === 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                    if (invalidField === 'password') setInvalidField(null)
                  }}
                  required
                />
                <button
                  type="button"
                  className="password-field__toggle"
                  disabled={submitting}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {mode === 'register' && (
                <span className="field__hint">
                  Minimum 8 characters. Protected with salted scrypt hashing.
                </span>
              )}
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block auth-form__submit"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                </>
              ) : (
                <>
                  {mode === 'login' ? 'Sign in' : 'Create account'}
                  <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="auth-form__switch">
            <span>
              {mode === 'login' ? 'Need an operator account?' : 'Already have an account?'}
            </span>
            <button
              type="button"
              className="auth-switch-link"
              disabled={submitting}
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
