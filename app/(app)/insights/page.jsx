'use client'

import { useEffect, useState } from 'react'
import AppShell from '@/components/AppShell'

const T = {
  bgBase: '#0F1117', bgSurface: '#181C26', bgElevated: '#1E2333', bgHover: '#242840',
  border: '#2A2F42', borderSub: '#222638',
  txPrimary: '#E8EAF2', txSecondary: '#7B82A0', txMuted: '#4E5470',
  teal: '#1FB8A0', tealDim: '#0E3530', tealMid: '#155F54',
  green: '#5DBE6E', greenDim: '#0E2E14',
  amber: '#E09B2B', amberDim: '#3A2A0A',
}

function fmtWeek(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function InsightsPage() {
  const [digests, setDigests] = useState([])
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [dRes, sRes] = await Promise.all([
          fetch('/api/insights/digests'),
          fetch('/api/analytics/overview'),
        ])
        if (dRes.ok) setDigests(await dRes.json())
        if (sRes.ok) setStats(await sRes.json())
      } catch (_) {}
      setLoading(false)
    }
    load()
  }, [])

  return (
    <AppShell>
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* ── All-time stats ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px' }}>
          {[
            { label: 'Total patients',    value: stats?.totalPatients    ?? '—' },
            { label: 'Total verified',    value: stats?.totalVerified    ?? '—' },
            { label: 'Conversion rate',   value: stats?.conversionRate ? `${stats.conversionRate}%` : '—' },
            { label: 'Avg rating',        value: stats?.avgRating ? `${stats.avgRating}★` : '—' },
          ].map(c => (
            <div key={c.label} style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
              borderRadius: '10px', padding: '14px 16px' }}>
              <span style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: T.txMuted, display: 'block', marginBottom: '4px' }}>
                {c.label}
              </span>
              <span style={{ fontSize: '23px', fontWeight: 500 }}>{c.value}</span>
            </div>
          ))}
        </div>

        {/* ── Weekly digests ── */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: '12px' }}>
            <p style={{ fontSize: '15px', fontWeight: 500 }}>Weekly feedback digests</p>
            <p style={{ fontSize: '12px', color: T.txSecondary }}>
              AI-generated summaries of all 1–2 star feedback
            </p>
          </div>

          {loading ? (
            <div style={{ color: T.txMuted, padding: '20px 0' }}>Loading…</div>
          ) : digests.length === 0 ? (
            <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
              borderRadius: '12px', padding: '48px 40px', textAlign: 'center' }}>
              <p style={{ fontSize: '14px', color: T.txSecondary, marginBottom: '6px' }}>
                No digests yet
              </p>
              <p style={{ fontSize: '12px', color: T.txMuted, lineHeight: 1.6 }}>
                The weekly digest runs automatically every Sunday night.<br />
                It collects all 1–2 star feedback and sends an AI summary here and by email.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {digests.map(d => (
                <div key={d.id} style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
                  borderRadius: '12px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between',
                    alignItems: 'flex-start', marginBottom: '14px' }}>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: 500 }}>
                        Week of {fmtWeek(d.week_start)} – {fmtWeek(d.week_end)}
                      </p>
                      <p style={{ fontSize: '11px', color: T.txMuted, marginTop: '2px' }}>
                        {d.total_feedback_responses} complaint{d.total_feedback_responses !== 1 ? 's' : ''} collected
                      </p>
                    </div>
                  </div>

                  {d.summary_text && (
                    <div style={{ background: T.bgElevated, borderLeft: `2px solid ${T.teal}`,
                      borderRadius: '7px', padding: '12px', marginBottom: '14px',
                      fontSize: '13px', color: T.txSecondary, lineHeight: 1.65 }}>
                      {d.summary_text}
                    </div>
                  )}

                  {d.top_themes && d.top_themes.length > 0 && (
                    <div>
                      <p style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                        letterSpacing: '0.05em', color: T.txMuted, marginBottom: '8px' }}>
                        Top themes
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {d.top_themes.map((theme, i) => (
                          <span key={i} style={{ background: T.bgElevated, border: `1px solid ${T.border}`,
                            borderRadius: '5px', padding: '3px 9px', fontSize: '12px', color: T.txSecondary }}>
                            {theme}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
