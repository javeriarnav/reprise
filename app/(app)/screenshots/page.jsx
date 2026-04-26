'use client'

import { useEffect, useState, useCallback } from 'react'
import AppShell from '@/components/AppShell'

const T = {
  bgBase: '#0F1117', bgSurface: '#181C26', bgElevated: '#1E2333', bgHover: '#242840',
  border: '#2A2F42', borderSub: '#222638',
  txPrimary: '#E8EAF2', txSecondary: '#7B82A0', txMuted: '#4E5470',
  teal: '#1FB8A0', tealDim: '#0E3530', tealMid: '#155F54',
  red: '#E05050', redDim: '#3A1010', redMid: '#5A2020',
  green: '#5DBE6E', greenDim: '#0E2E14', greenMid: '#1E5C28',
  amber: '#E09B2B', amberDim: '#3A2A0A',
}

function fmtTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function ScreenshotsPage() {
  const [queue,   setQueue]   = useState([])
  const [log,     setLog]     = useState([])
  const [loading, setLoading] = useState(true)
  const [notes,   setNotes]   = useState({}) // { [screenshotId]: note text }
  const [acting,  setActing]  = useState({}) // { [screenshotId]: 'approving' | 'rejecting' }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [qRes, lRes] = await Promise.all([
        fetch('/api/screenshots?status=needs_review'),
        fetch('/api/screenshots?status=resolved'),
      ])
      if (qRes.ok) setQueue(await qRes.json())
      if (lRes.ok) setLog(await lRes.json())
    } catch (_) {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function approve(id) {
    setActing(a => ({ ...a, [id]: 'approving' }))
    try {
      await fetch(`/api/screenshots/${id}/approve`, { method: 'POST' })
      await load()
    } catch (_) {}
    setActing(a => ({ ...a, [id]: null }))
  }

  async function reject(id) {
    setActing(a => ({ ...a, [id]: 'rejecting' }))
    try {
      await fetch(`/api/screenshots/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: notes[id] || '' }),
      })
      await load()
    } catch (_) {}
    setActing(a => ({ ...a, [id]: null }))
  }

  return (
    <AppShell>
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* ── Manual review queue ── */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <p style={{ fontSize: '14px', fontWeight: 500 }}>Needs manual review</p>
            {queue.length > 0 && (
              <span style={{ background: T.redDim, color: T.red, border: `1px solid ${T.redMid}`,
                borderRadius: '9px', fontSize: '10px', fontWeight: 700,
                padding: '2px 7px' }}>
                {queue.length}
              </span>
            )}
          </div>

          {loading ? (
            <div style={{ color: T.txMuted, padding: '20px 0' }}>Loading…</div>
          ) : queue.length === 0 ? (
            <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
              borderRadius: '12px', padding: '32px', textAlign: 'center' }}>
              <p style={{ color: T.green, fontSize: '14px', marginBottom: '4px' }}>✓ Queue is clear</p>
              <p style={{ color: T.txMuted, fontSize: '12px' }}>
                All screenshots have been processed by AI. Nothing needs your attention right now.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {queue.map(sc => (
                <div key={sc.id} style={{ background: T.bgSurface, border: `1px solid ${T.amberDim}`,
                  borderRadius: '12px', padding: '16px', display: 'flex', gap: '16px', alignItems: 'flex-start' }}>

                  {/* Thumbnail placeholder */}
                  <div style={{ width: '80px', height: '64px', background: T.bgElevated,
                    border: `1px solid ${T.border}`, borderRadius: '7px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {sc.storage_path ? (
                      <a href={sc.public_url} target="_blank" rel="noreferrer"
                        style={{ color: T.teal, fontSize: '11px' }}>View →</a>
                    ) : (
                      <span style={{ fontSize: '10px', color: T.txMuted }}>No img</span>
                    )}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '13px', fontWeight: 500 }}>{sc.patient_name || 'Unknown patient'}</p>
                    <p style={{ fontSize: '11px', color: T.txSecondary, marginTop: '2px' }}>
                      {sc.patient_phone}
                    </p>
                    {sc.ai_check_reason && (
                      <p style={{ fontSize: '11px', color: T.amber, marginTop: '6px',
                        background: T.amberDim, padding: '5px 8px', borderRadius: '5px' }}>
                        AI: {sc.ai_check_reason}
                      </p>
                    )}
                    <p style={{ fontSize: '10px', color: T.txMuted, marginTop: '6px' }}>
                      Received {fmtTime(sc.created_at)}
                    </p>

                    {/* Note input */}
                    <input
                      style={{ marginTop: '10px', background: T.bgElevated, border: `1px solid ${T.border}`,
                        borderRadius: '6px', padding: '6px 9px', fontSize: '12px',
                        color: T.txPrimary, outline: 'none', width: '100%' }}
                      placeholder="Add note (optional for rejection)…"
                      value={notes[sc.id] || ''}
                      onChange={e => setNotes(n => ({ ...n, [sc.id]: e.target.value }))}
                    />
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}>
                    <button onClick={() => approve(sc.id)}
                      disabled={!!acting[sc.id]}
                      style={{ background: T.tealDim, border: `1px solid ${T.tealMid}`,
                        color: T.teal, borderRadius: '6px', padding: '6px 14px',
                        fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      {acting[sc.id] === 'approving' ? 'Approving…' : '✓ Approve'}
                    </button>
                    <button onClick={() => reject(sc.id)}
                      disabled={!!acting[sc.id]}
                      style={{ background: 'none', border: `1px solid ${T.border}`,
                        color: T.txMuted, borderRadius: '6px', padding: '6px 14px',
                        fontSize: '12px', cursor: 'pointer' }}>
                      {acting[sc.id] === 'rejecting' ? 'Rejecting…' : '✗ Reject'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Verification log ── */}
        <div>
          <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: '12px' }}>Verification log</p>
          <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
            borderRadius: '12px', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1.5fr',
              padding: '10px 16px', borderBottom: `1px solid ${T.border}`,
              fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
              letterSpacing: '0.06em', color: T.txMuted }}>
              <span>Patient</span><span>Received</span><span>Result</span><span>AI note</span>
            </div>
            {loading ? (
              <div style={{ padding: '30px', textAlign: 'center', color: T.txMuted }}>Loading…</div>
            ) : log.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: T.txMuted }}>
                No verified screenshots yet.
              </div>
            ) : (
              log.map((sc, i) => (
                <div key={sc.id}
                  style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1.5fr',
                    padding: '11px 16px', alignItems: 'center',
                    borderBottom: i < log.length - 1 ? `1px solid ${T.borderSub}` : 'none' }}>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500 }}>{sc.patient_name}</p>
                    <p style={{ fontSize: '11px', color: T.txSecondary }}>{sc.patient_phone}</p>
                  </div>
                  <div style={{ fontSize: '11px', color: T.txMuted }}>{fmtTime(sc.created_at)}</div>
                  <div>
                    <ResultChip status={sc.status} />
                  </div>
                  <div style={{ fontSize: '11px', color: T.txSecondary, lineHeight: 1.4 }}>
                    {sc.ai_check_reason || sc.note || '—'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

function ResultChip({ status }) {
  const map = {
    auto_verified: { label: 'Auto-verified', color: T.green,  bg: T.greenDim },
    verified:      { label: 'Approved',      color: T.green,  bg: T.greenDim },
    rejected:      { label: 'Rejected',      color: T.red,    bg: T.redDim },
    needs_review:  { label: 'Pending',       color: T.amber,  bg: T.amberDim },
  }
  const s = map[status] || { label: status, color: T.txMuted, bg: T.bgElevated }
  return (
    <span style={{ background: s.bg, color: s.color, borderRadius: '5px',
      padding: '2px 8px', fontSize: '11px', fontWeight: 500 }}>
      {s.label}
    </span>
  )
}
