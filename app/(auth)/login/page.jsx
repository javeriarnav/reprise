'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

const S = {
  page: {
    background: 'var(--bg-base)',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px',
    color: 'var(--text-primary)',
  },
  card: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '12px',
    padding: '32px',
    width: '100%',
    maxWidth: '380px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  head: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    textAlign: 'center',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '9px',
  },
  brandMark: {
    width: '26px',
    height: '26px',
    borderRadius: '7px',
    background: 'var(--teal)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandName: { fontSize: '15px', fontWeight: 500 },
  tagline: { fontSize: '13px', color: 'var(--text-secondary)' },
  tabs: {
    display: 'flex',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '7px',
    padding: '3px',
    gap: '3px',
  },
  tabActive: {
    flex: 1,
    padding: '7px',
    borderRadius: '5px',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  tabInactive: {
    flex: 1,
    padding: '7px',
    borderRadius: '5px',
    background: 'transparent',
    border: '1px solid transparent',
    color: 'var(--text-secondary)',
    fontSize: '13px',
    fontWeight: 400,
    cursor: 'pointer',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '16px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: {
    fontSize: '10px',
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-muted)',
  },
  input: {
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '7px',
    padding: '7px 11px',
    fontSize: '13px',
    color: 'var(--text-primary)',
    outline: 'none',
    width: '100%',
  },
  inputFocus: { border: '1px solid var(--teal)' },
  btnPrimary: {
    background: 'var(--teal)',
    color: '#fff',
    border: 'none',
    borderRadius: '7px',
    padding: '9px 16px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    width: '100%',
  },
  forgotRow: { textAlign: 'right', marginTop: '-8px' },
  forgotLink: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    textDecoration: 'none',
    background: 'none',
    border: 'none',
    padding: 0,
  },
  error: {
    background: 'var(--red-dim)',
    border: '1px solid #5A2020',
    borderRadius: '7px',
    padding: '9px 11px',
    fontSize: '11px',
    color: 'var(--red)',
    lineHeight: 1.5,
  },
  hint: {
    background: 'var(--bg-elevated)',
    borderLeft: '2px solid var(--teal)',
    borderRadius: '7px',
    padding: '9px 11px',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
}

export default function LoginPage() {
  const router = useRouter()
  const [tab, setTab] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [focusedField, setFocusedField] = useState(null)

  function inputStyle(field) {
    return focusedField === field
      ? { ...S.input, border: '1px solid var(--teal)' }
      : S.input
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()

    if (tab === 'signup') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        setLoading(false)
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        setLoading(false)
        return
      }

      const { error: signUpError } = await supabase.auth.signUp({ email, password })
      if (signUpError) {
        setError(signUpError.message)
        setLoading(false)
        return
      }
      // After signup, go to onboarding
      router.push('/onboarding')
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) {
        setError(signInError.message)
        setLoading(false)
        return
      }
      router.push('/dashboard')
    }

    setLoading(false)
  }

  return (
    <div style={S.page}>
      <div style={S.card}>
        {/* Brand */}
        <div style={S.head}>
          <div style={S.brand}>
            <div style={S.brandMark}>
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 2h5a3 3 0 0 1 0 6H3V2z" />
                <path d="M3 8h2.5l3 4" />
              </svg>
            </div>
            <span style={S.brandName}>Reprise</span>
          </div>
          <p style={S.tagline}>Google Review Manager</p>
        </div>

        {/* Tabs */}
        <div style={S.tabs}>
          <button
            style={tab === 'signin' ? S.tabActive : S.tabInactive}
            onClick={() => { setTab('signin'); setError('') }}
            type="button"
          >
            Sign in
          </button>
          <button
            style={tab === 'signup' ? S.tabActive : S.tabInactive}
            onClick={() => { setTab('signup'); setError('') }}
            type="button"
          >
            Create account
          </button>
        </div>

        {/* Form */}
        <form style={S.form} onSubmit={handleSubmit}>
          <div style={S.inputGroup}>
            <label style={S.label}>Email</label>
            <input
              style={inputStyle('email')}
              type="email"
              placeholder="doctor@clinic.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              required
              autoComplete="email"
            />
          </div>

          <div style={S.inputGroup}>
            <label style={S.label}>Password</label>
            <input
              style={inputStyle('password')}
              type="password"
              placeholder={tab === 'signup' ? 'Min. 8 characters' : '••••••••'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              required
              autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>

          {tab === 'signup' && (
            <div style={S.inputGroup}>
              <label style={S.label}>Confirm password</label>
              <input
                style={inputStyle('confirm')}
                type="password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                onFocus={() => setFocusedField('confirm')}
                onBlur={() => setFocusedField(null)}
                required
                autoComplete="new-password"
              />
            </div>
          )}

          {tab === 'signin' && (
            <div style={S.forgotRow}>
              <a href="/forgot-password" style={S.forgotLink}>Forgot password?</a>
            </div>
          )}

          {error && <div style={S.error}>{error}</div>}

          {tab === 'signup' && (
            <div style={S.hint}>
              After creating your account, you&apos;ll set up your clinic in a quick 5-minute onboarding.
            </div>
          )}

          <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Please wait...' : tab === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}
