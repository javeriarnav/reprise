'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'

const T = {
  bg:      '#F9FAFB',
  white:   '#FFFFFF',
  teal:    '#0D9488',
  tealDark:'#0F766E',
  text:    '#111827',
  muted:   '#6B7280',
  border:  '#E5E7EB',
  red:     '#EF4444',
}

export default function FeedbackFormPage() {
  const { token } = useParams()

  const [state, setState] = useState('loading') // loading | form | submitted | error | already_done
  const [patientName, setPatientName] = useState('')
  const [q1, setQ1] = useState('')
  const [q2, setQ2] = useState('')
  const [q3, setQ3] = useState('neutral')
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch(`/api/feedback/${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setState('error'); return }
        if (data.alreadySubmitted) { setState('already_done'); return }
        setPatientName(data.patientName || 'there')
        setState('form')
      })
      .catch(() => setState('error'))
  }, [token])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!q1.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/feedback/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q1, q2, q3, comments }),
      })
      const data = await res.json()
      if (data.ok) {
        setState('submitted')
      } else {
        alert(data.error || 'Something went wrong. Please try again.')
      }
    } catch {
      alert('Could not submit. Please check your connection.')
    } finally {
      setSubmitting(false)
    }
  }

  if (state === 'loading') {
    return (
      <div style={styles.center}>
        <div style={styles.spinner} />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div style={styles.center}>
        <div style={styles.card}>
          <h2 style={{ color: T.red, marginBottom: 8 }}>Link not found</h2>
          <p style={{ color: T.muted }}>This feedback link is invalid or has expired.</p>
        </div>
      </div>
    )
  }

  if (state === 'already_done') {
    return (
      <div style={styles.center}>
        <div style={styles.card}>
          <div style={styles.checkCircle}>✓</div>
          <h2 style={styles.heading}>Already submitted</h2>
          <p style={{ color: T.muted }}>We have already received your feedback. Thank you!</p>
        </div>
      </div>
    )
  }

  if (state === 'submitted') {
    return (
      <div style={styles.center}>
        <div style={styles.card}>
          <div style={styles.checkCircle}>✓</div>
          <h2 style={styles.heading}>Thank you, {patientName}!</h2>
          <p style={{ color: T.muted, marginTop: 8 }}>
            Your feedback helps us improve. We genuinely appreciate you taking the time.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>We'd love your feedback</h1>
        <p style={{ color: T.muted, marginBottom: 28 }}>
          Hi {patientName}, we're sorry your experience wasn't perfect. Please take 2 minutes to help us improve.
        </p>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>
            What went wrong? <span style={{ color: T.red }}>*</span>
          </label>
          <textarea
            style={styles.textarea}
            placeholder="Describe what you experienced..."
            value={q1}
            onChange={e => setQ1(e.target.value)}
            rows={3}
            required
          />

          <label style={styles.label}>How can we improve?</label>
          <textarea
            style={styles.textarea}
            placeholder="What would have made your visit better?"
            value={q2}
            onChange={e => setQ2(e.target.value)}
            rows={3}
          />

          <label style={styles.label}>How are you feeling about us overall?</label>
          <div style={styles.sentimentRow}>
            {[
              { value: 'upset', label: '😠 Upset' },
              { value: 'disappointed', label: '😕 Disappointed' },
              { value: 'neutral', label: '😐 Neutral' },
            ].map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setQ3(opt.value)}
                style={{
                  ...styles.sentimentBtn,
                  background:   q3 === opt.value ? T.teal : T.white,
                  color:        q3 === opt.value ? T.white : T.text,
                  borderColor:  q3 === opt.value ? T.teal : T.border,
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label style={styles.label}>Anything else you'd like to add?</label>
          <textarea
            style={styles.textarea}
            placeholder="Optional — any other comments..."
            value={comments}
            onChange={e => setComments(e.target.value)}
            rows={2}
          />

          <button
            type="submit"
            disabled={submitting || !q1.trim()}
            style={{
              ...styles.submitBtn,
              opacity: submitting || !q1.trim() ? 0.6 : 1,
              cursor:  submitting || !q1.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: T.bg,
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '40px 16px',
  },
  center: {
    minHeight: '100vh',
    background: T.bg,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    background: T.white,
    borderRadius: 12,
    padding: '32px 28px',
    width: '100%',
    maxWidth: 520,
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    color: T.text,
    marginBottom: 8,
    textAlign: 'left',
  },
  heading: {
    fontSize: 20,
    fontWeight: 700,
    color: T.text,
    marginBottom: 8,
  },
  label: {
    display: 'block',
    fontSize: 14,
    fontWeight: 600,
    color: T.text,
    marginBottom: 6,
    marginTop: 20,
    textAlign: 'left',
  },
  textarea: {
    width: '100%',
    border: `1px solid ${T.border}`,
    borderRadius: 8,
    padding: '10px 12px',
    fontSize: 14,
    color: T.text,
    resize: 'vertical',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    outline: 'none',
  },
  sentimentRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  sentimentBtn: {
    border: '1px solid',
    borderRadius: 8,
    padding: '8px 14px',
    fontSize: 14,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.15s',
  },
  submitBtn: {
    marginTop: 24,
    width: '100%',
    background: T.teal,
    color: T.white,
    border: 'none',
    borderRadius: 8,
    padding: '12px 0',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  checkCircle: {
    width: 52,
    height: 52,
    borderRadius: '50%',
    background: T.teal,
    color: T.white,
    fontSize: 24,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  },
  spinner: {
    width: 36,
    height: 36,
    border: `3px solid ${T.border}`,
    borderTopColor: T.teal,
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
}
