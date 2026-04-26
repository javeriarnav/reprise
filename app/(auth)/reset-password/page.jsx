'use client'

import { useState, useEffect } from 'react'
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
  head: { display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'center' },
  brand: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9px' },
  brandMark: {
    width: '26px', height: '26px', borderRadius: '7px', background: 'var(--teal)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  brandName: { fontSize: '15px', fontWeight: 500 },
  screenTitle: { fontSize: '15px', fontWeight: 500 },
  subtitle: { fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 },
  form: { display: 'flex', flexDirection: 'column', gap: '16px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: {
    fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
    letterSpacing: '0.06em', color: 'var(--text-muted)',
  },
  input: {
    background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: 'var(--text-primary)', outline: 'none', width: '100%',
  },
  btnPrimary: {
    background: 'var(--teal)', color: '#fff', border: 'none',
    borderRadius: '7px', padding: '9px 16px',
    fontSize: '13px', fontWeight: 500, cursor: 'pointer', width: '100%',
  },
  error: {
    background: 'var(--red-dim)', border: '1px solid #5A2020',
    borderRadius: '7px', padding: '9px 11px',
    fontSize: '11px', color: 'var(--red)', lineHeight: 1.5,
  },
  success: {
    background: 'var(--teal-dim)', border: '1px solid var(--teal)',
    borderRadius: '7px', padding: '16px',
    fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6,
    textAlign: 'center',
  },
}

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [focused, setFocused] = useState(null)

  // Supabase sends the user back with a session in the URL hash
  // @supabase/ssr handles this via the auth.onAuthStateChange listener
  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // User is in password recovery mode — form is ready
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: err } = await supabase.auth.updateUser({ password })

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    setDone(true)
    setTimeout(() => router.push('/login'), 2500)
  }

  function inputStyle(field) {
    return focused === field ? { ...S.input, border: '1px solid var(--teal)' } : S.input
  }

  return (
    <div style={S.page}>
      <div style={S.card}>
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
          <p style={S.screenTitle}>Set a new password</p>
          <p style={S.subtitle}>Choose a strong password for your account.</p>
        </div>

        {done ? (
          <div style={S.success}>
            <p style={{ fontWeight: 500, marginBottom: '8px' }}>Password updated</p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Redirecting you to sign in...
            </p>
          </div>
        ) : (
          <form style={S.form} onSubmit={handleSubmit}>
            <div style={S.inputGroup}>
              <label style={S.label}>New password</label>
              <input
                style={inputStyle('password')}
                type="password"
                placeholder="Min. 8 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused(null)}
                required
                autoComplete="new-password"
              />
            </div>

            <div style={S.inputGroup}>
              <label style={S.label}>Confirm password</label>
              <input
                style={inputStyle('confirm')}
                type="password"
                placeholder="Re-enter password"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                onFocus={() => setFocused('confirm')}
                onBlur={() => setFocused(null)}
                required
                autoComplete="new-password"
              />
            </div>

            {error && <div style={S.error}>{error}</div>}

            <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Set new password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
