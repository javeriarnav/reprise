'use client'

import { useEffect, useState } from 'react'
import AppShell from '@/components/AppShell'

const T = {
  bgBase: '#0F1117', bgSurface: '#181C26', bgElevated: '#1E2333', bgHover: '#242840',
  border: '#2A2F42', borderSub: '#222638',
  txPrimary: '#E8EAF2', txSecondary: '#7B82A0', txMuted: '#4E5470',
  teal: '#1FB8A0', tealDim: '#0E3530',
  red: '#E05050', redDim: '#3A1010',
  amber: '#E09B2B', amberDim: '#3A2A0A',
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function FeedbackPage() {
  const [responses, setResponses] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [expanded,  setExpanded]  = useState(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/feedback')
        if (res.ok) setResponses(await res.json())
      } catch (_) {}
      setLoading(false)
    }
    load()
  }, [])

  return (
    <AppShell>
      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: '16px' }}>
          <div>
            <p style={{ fontSize: '15px', fontWeight: 500 }}>Feedback responses</p>
            <p style={{ fontSize: '12px', color: T.txSecondary, marginTop: '3px' }}>
              From patients who rated 1–2 stars. These never reached Google.
            </p>
          </div>
          {responses.length > 0 && (
            <span style={{ background: T.amberDim, color: T.amber, borderRadius: '9px',
              fontSize: '11px', fontWeight: 500, padding: '3px 10px' }}>
              {responses.length} {responses.length === 1 ? 'response' : 'responses'}
            </span>
          )}
        </div>

        <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
          borderRadius: '12px', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: T.txMuted }}>Loading…</div>
          ) : responses.length === 0 ? (
            <div style={{ padding: '60px 40px', textAlign: 'center' }}>
              <p style={{ color: T.green, fontSize: '14px', marginBottom: '4px' }}>✓ No complaints yet</p>
              <p style={{ color: T.txMuted, fontSize: '12px', lineHeight: 1.6 }}>
                Patients who rate 1–2 stars are sent here instead of Google Reviews.<br />
                Feedback form responses will appear here.
              </p>
            </div>
          ) : (
            responses.map((r, i) => (
              <div key={r.id}>
                <div
                  style={{ padding: '14px 16px', borderBottom: `1px solid ${T.borderSub}`,
                    cursor: 'pointer', transition: 'background 0.12s' }}
                  onMouseEnter={e => e.currentTarget.style.background = T.bgHover}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: 500 }}>{r.patient_name || 'Anonymous'}</p>
                      <p style={{ fontSize: '11px', color: T.txSecondary, marginTop: '2px' }}>
                        {r.patient_phone} · {fmtDate(r.form_submitted_at || r.created_at)}
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {r.form_submitted_at ? (
                        <span style={{ background: T.tealDim, color: T.teal, borderRadius: '5px',
                          padding: '2px 8px', fontSize: '10px', fontWeight: 500 }}>
                          Form submitted
                        </span>
                      ) : (
                        <span style={{ background: T.bgElevated, color: T.txMuted, borderRadius: '5px',
                          padding: '2px 8px', fontSize: '10px' }}>
                          Link sent — not opened
                        </span>
                      )}
                      <span style={{ color: T.txMuted, fontSize: '14px' }}>
                        {expanded === r.id ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>
                </div>

                {expanded === r.id && r.form_submitted_at && (
                  <div style={{ padding: '16px', background: T.bgElevated,
                    borderBottom: `1px solid ${T.borderSub}` }}>
                    {[
                      ['What didn\'t go well?',          r.q1_what_went_wrong],
                      ['How could we improve?',          r.q2_how_we_can_improve],
                      ['Overall experience',             r.q3_overall_sentiment],
                      ['Additional comments',            r.additional_comments],
                    ].filter(([, v]) => v).map(([label, val]) => (
                      <div key={label} style={{ marginBottom: '12px' }}>
                        <p style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                          letterSpacing: '0.05em', color: T.txMuted, marginBottom: '4px' }}>{label}</p>
                        <p style={{ fontSize: '13px', color: T.txPrimary, lineHeight: 1.5 }}>{val}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  )
}
