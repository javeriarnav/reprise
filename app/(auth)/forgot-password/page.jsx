'use client'

import { useState } from 'react'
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
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: 'var(--text-primary)', outline: 'none', width: '100%',
  },
  btnPrimary: {
    background: 'var(--teal)', color: '#fff', border: 'none',
    borderRadius: '7px', padding: '9px 16px',
    fontSize: '13px', fontWeight: 500, cursor: 'pointer', width: '100%',
  },
  backLink: {
    textAlign: 'center', fontSize: '11px', color: 'var(--text-secondary)',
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [focused, setFocused] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    if (err) {
      setError(err.message)
    } else {
      setSent(true)
    }
    setLoading(false)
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
        </div>

        {sent ? (
          <div style={S.success}>
            <p style={{ fontWeight: 500, marginBottom: '8px' }}>Check your inbox</p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              We sent a reset link to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>.
              Open it on any device to set a new password.
            </p>
          </div>
        ) : (
          <>
            <div style={S.head}>
              <p style={S.screenTitle}>Reset your password</p>
              <p style={S.subtitle}>Enter your email and we&apos;ll send a reset link.</p>
            </div>

            <form style={S.form} onSubmit={handleSubmit}>
              <div style={S.inputGroup}>
                <label style={S.label}>Email</label>
                <input
                  style={{ ...S.input, ...(focused ? { border: '1px solid var(--teal)' } : {}) }}
                  type="email"
                  placeholder="doctor@clinic.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  required
                  autoComplete="email"
                />
              </div>

              {error && <div style={S.error}>{error}</div>}

              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
                {loading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          </>
        )}

        <div style={S.backLink}>
          <a href="/login" style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>← Back to sign in</a>
        </div>
      </div>
    </div>
  )
}
