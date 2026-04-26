'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/AppShell'

const T = {
  bgBase:     '#0F1117',
  bgSurface:  '#181C26',
  bgElevated: '#1E2333',
  bgHover:    '#242840',
  border:     '#2A2F42',
  borderSub:  '#222638',
  txPrimary:  '#E8EAF2',
  txSecondary:'#7B82A0',
  txMuted:    '#4E5470',
  teal:       '#1FB8A0',
  tealDim:    '#0E3530',
  tealMid:    '#155F54',
  red:        '#E05050',
  redDim:     '#3A1010',
  green:      '#5DBE6E',
  greenDim:   '#0E2E14',
  amber:      '#E09B2B',
  amberDim:   '#3A2A0A',
}

const STATUS_LABELS = {
  pending:       { label: 'Pending',       color: '#7B82A0', bg: '#1E2333' },
  sent:          { label: 'WA sent',       color: '#E09B2B', bg: '#3A2A0A' },
  failed:        { label: 'WA failed',     color: '#E05050', bg: '#3A1010' },
  pre_screened:  { label: 'Pre-screened',  color: '#1FB8A0', bg: '#0E3530' },
  submitted:     { label: 'Submitted',     color: '#1FB8A0', bg: '#0E3530' },
  auto_verified: { label: 'Verified ✓',   color: '#5DBE6E', bg: '#0E2E14' },
  needs_review:  { label: 'Needs review',  color: '#E09B2B', bg: '#3A2A0A' },
  verified:      { label: 'Verified ✓',   color: '#5DBE6E', bg: '#0E2E14' },
  rejected:      { label: 'Rejected',      color: '#E05050', bg: '#3A1010' },
}

function StatusChip({ status }) {
  const s = STATUS_LABELS[status] || { label: status, color: '#7B82A0', bg: '#1E2333' }
  return (
    <span style={{ background: s.bg, color: s.color, borderRadius: '5px',
      padding: '2px 8px', fontSize: '11px', fontWeight: 500, whiteSpace: 'nowrap' }}>
      {s.label}
    </span>
  )
}

function StarRating({ score }) {
  if (!score) return <span style={{ color: T.txMuted, fontSize: '11px' }}>—</span>
  const colors = { 1: '#E05050', 2: '#E05050', 3: '#E09B2B', 4: '#5DBE6E', 5: '#5DBE6E' }
  return (
    <span style={{ color: colors[score] || T.txSecondary, fontWeight: 500, fontSize: '12px' }}>
      {'★'.repeat(score)}{'☆'.repeat(5 - score)} {score}/5
    </span>
  )
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function DashboardPage() {
  const router = useRouter()
  const [stats,    setStats]    = useState(null)
  const [patients, setPatients] = useState([])
  const [total,    setTotal]    = useState(0)
  const [page,     setPage]     = useState(1)
  const [search,   setSearch]   = useState('')
  const [filter,   setFilter]   = useState('all')
  const [loading,  setLoading]  = useState(true)
  const [adding,   setAdding]   = useState(false)
  const [panelOpen,setPanelOpen]= useState(false)
  const [newPt,    setNewPt]    = useState({ name: '', phone: '' })
  const [addError, setAddError] = useState('')
  const [addDone,  setAddDone]  = useState(false)
  const [focused,  setFocused]  = useState(null)
  const LIMIT = 20

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/overview')
      if (res.ok) setStats(await res.json())
    } catch (_) {}
  }, [])

  const loadPatients = useCallback(async (p = 1, q = search, f = filter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: p, limit: LIMIT })
      if (q) params.set('search', q)
      if (f !== 'all') params.set('status', f)
      const res = await fetch(`/api/patients?${params}`)
      if (res.ok) {
        const data = await res.json()
        if (p === 1) setPatients(data.patients)
        else setPatients(prev => [...prev, ...data.patients])
        setTotal(data.total)
      }
    } catch (_) {}
    setLoading(false)
  }, [search, filter])

  useEffect(() => { loadStats(); loadPatients(1) }, [])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); loadPatients(1, search, filter) }, 350)
    return () => clearTimeout(t)
  }, [search, filter])

  async function addPatient() {
    if (!newPt.name.trim()) { setAddError('Patient name is required.'); return }
    if (!newPt.phone.trim()) { setAddError('Phone number is required.'); return }
    setAddError(''); setAdding(true)
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newPt.name.trim(), phone: newPt.phone.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error || 'Could not add patient.'); setAdding(false); return }
      setAddDone(true)
      setNewPt({ name: '', phone: '' })
      setTimeout(() => {
        setAddDone(false)
        setPanelOpen(false)
        loadPatients(1, search, filter)
        loadStats()
      }, 1800)
    } catch (_) {
      setAddError('Network error. Try again.')
    }
    setAdding(false)
  }

  const iF = field => ({
    background: T.bgElevated, border: `1px solid ${focused === field ? T.teal : T.border}`,
    borderRadius: '7px', padding: '8px 11px', fontSize: '13px', color: T.txPrimary,
    outline: 'none', width: '100%',
  })

  const statCards = [
    { label: 'Added today',    value: stats?.addedToday    ?? '—', sub: 'patients' },
    { label: 'Pre-screened',   value: stats?.preScreened   ?? '—', sub: 'replied to WA' },
    { label: 'Auto-verified',  value: stats?.autoVerified  ?? '—', sub: 'reviews confirmed' },
    { label: 'Avg rating',     value: stats?.avgRating ? `${stats.avgRating}★` : '—', sub: 'from replies' },
  ]

  return (
    <AppShell>
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

        {/* ── Stat cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '12px' }}>
          {statCards.map(c => (
            <div key={c.label} style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
              borderRadius: '10px', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                letterSpacing: '0.06em', color: T.txMuted }}>{c.label}</span>
              <span style={{ fontSize: '23px', fontWeight: 500, lineHeight: 1.1 }}>{c.value}</span>
              <span style={{ fontSize: '11px', color: T.txMuted }}>{c.sub}</span>
            </div>
          ))}
        </div>

        {/* ── Controls row ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
            <svg style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none' }} width="13" height="13" viewBox="0 0 16 16" fill="none"
              stroke={T.txMuted} strokeWidth="1.5" strokeLinecap="round">
              <circle cx="7" cy="7" r="5" /><path d="M12 12l2.5 2.5" />
            </svg>
            <input
              style={{ background: T.bgElevated, border: `1px solid ${T.border}`, borderRadius: '7px',
                padding: '7px 11px 7px 30px', fontSize: '13px', color: T.txPrimary, outline: 'none',
                width: '100%' }}
              placeholder="Search by name or phone…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Status filter */}
          <select
            value={filter}
            onChange={e => { setFilter(e.target.value); setPage(1) }}
            style={{ background: T.bgElevated, border: `1px solid ${T.border}`, borderRadius: '7px',
              padding: '7px 11px', fontSize: '13px', color: T.txPrimary, outline: 'none', cursor: 'pointer' }}>
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="sent">WA sent</option>
            <option value="auto_verified">Auto-verified</option>
            <option value="needs_review">Needs review</option>
          </select>

          <div style={{ flex: 1 }} />

          {/* Add patient button */}
          <button
            onClick={() => { setPanelOpen(true); setAddDone(false); setAddError('') }}
            style={{ background: T.teal, color: '#fff', border: 'none', borderRadius: '7px',
              padding: '8px 16px', fontSize: '13px', fontWeight: 500, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#fff"
              strokeWidth="2" strokeLinecap="round"><path d="M6 1v10M1 6h10" /></svg>
            Add patient
          </button>
        </div>

        {/* ── Patient table ── */}
        <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`, borderRadius: '12px',
          overflow: 'hidden' }}>
          {/* Table header */}
          <div style={{ display: 'grid',
            gridTemplateColumns: '2fr 1.4fr 1.2fr 1fr 1.2fr 1.2fr',
            padding: '10px 16px', borderBottom: `1px solid ${T.border}`,
            fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
            letterSpacing: '0.06em', color: T.txMuted }}>
            <span>Patient</span>
            <span>Phone</span>
            <span>Added</span>
            <span>Rating</span>
            <span>WA status</span>
            <span>Review</span>
          </div>

          {/* Rows */}
          {loading && patients.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: T.txMuted }}>Loading…</div>
          ) : patients.length === 0 ? (
            <div style={{ padding: '60px 40px', textAlign: 'center', color: T.txMuted }}>
              <div style={{ fontSize: '15px', marginBottom: '6px', color: T.txSecondary }}>No patients yet</div>
              <div style={{ fontSize: '12px' }}>Click "Add patient" to add your first patient.</div>
            </div>
          ) : (
            patients.map((pt, i) => (
              <div key={pt.id}
                onClick={() => router.push(`/dashboard/${pt.id}`)}
                style={{ display: 'grid',
                  gridTemplateColumns: '2fr 1.4fr 1.2fr 1fr 1.2fr 1.2fr',
                  padding: '11px 16px',
                  borderBottom: i < patients.length - 1 ? `1px solid ${T.borderSub}` : 'none',
                  cursor: 'pointer', transition: 'background 0.12s',
                  alignItems: 'center',
                }}
                onMouseEnter={e => e.currentTarget.style.background = T.bgHover}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: '13px' }}>{pt.name}</div>
                </div>
                <div style={{ fontSize: '12px', color: T.txSecondary }}>{pt.phone}</div>
                <div style={{ fontSize: '11px', color: T.txMuted }}>{fmtDate(pt.created_at)}</div>
                <div><StarRating score={pt.sentiment_score} /></div>
                <div><StatusChip status={pt.whatsapp_status} /></div>
                <div><StatusChip status={pt.review_status} /></div>
              </div>
            ))
          )}

          {/* Load more */}
          {patients.length < total && (
            <div style={{ padding: '12px', textAlign: 'center', borderTop: `1px solid ${T.borderSub}` }}>
              <button
                onClick={() => { const np = page + 1; setPage(np); loadPatients(np) }}
                style={{ background: T.bgElevated, border: `1px solid ${T.border}`,
                  borderRadius: '7px', padding: '6px 16px', fontSize: '12px',
                  color: T.txSecondary, cursor: 'pointer' }}>
                Load more ({total - patients.length} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Add patient slide-in panel ── */}
      {panelOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setPanelOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }}
          />
          {/* Panel */}
          <div style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: '360px',
            background: T.bgSurface, borderLeft: `1px solid ${T.border}`,
            zIndex: 50, display: 'flex', flexDirection: 'column', padding: '28px' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
              marginBottom: '20px' }}>
              <div>
                <p style={{ fontSize: '16px', fontWeight: 500 }}>Add patient</p>
                <p style={{ fontSize: '12px', color: T.txSecondary, marginTop: '3px', lineHeight: 1.5 }}>
                  A WhatsApp message will be sent 6 hours after adding.
                </p>
              </div>
              <button onClick={() => setPanelOpen(false)}
                style={{ background: T.bgElevated, border: `1px solid ${T.border}`,
                  borderRadius: '6px', padding: '4px 9px', fontSize: '18px', color: T.txMuted,
                  cursor: 'pointer', lineHeight: 1 }}>
                ×
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                  letterSpacing: '0.06em', color: T.txMuted }}>
                  Patient name *
                </label>
                <input style={iF('name')} placeholder="Priya Sharma"
                  value={newPt.name}
                  onChange={e => setNewPt(p => ({ ...p, name: e.target.value }))}
                  onFocus={() => setFocused('name')} onBlur={() => setFocused(null)}
                  onKeyDown={e => e.key === 'Enter' && addPatient()}
                  autoFocus
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
                  letterSpacing: '0.06em', color: T.txMuted }}>
                  WhatsApp number *
                </label>
                <input style={iF('phone')} placeholder="+91 98765 43210"
                  value={newPt.phone}
                  onChange={e => setNewPt(p => ({ ...p, phone: e.target.value }))}
                  onFocus={() => setFocused('phone')} onBlur={() => setFocused(null)}
                  onKeyDown={e => e.key === 'Enter' && addPatient()}
                />
                <p style={{ fontSize: '11px', color: T.txSecondary }}>
                  Include country code (+91 for India).
                </p>
              </div>

              {addError && (
                <div style={{ background: T.redDim, border: '1px solid #5A2020',
                  borderRadius: '7px', padding: '9px 11px', fontSize: '12px',
                  color: T.red, lineHeight: 1.5 }}>
                  {addError}
                </div>
              )}

              {addDone && (
                <div style={{ background: '#0E2E14', border: '1px solid #1E5C28',
                  borderRadius: '7px', padding: '9px 11px', fontSize: '12px',
                  color: T.green, lineHeight: 1.5 }}>
                  ✓ Patient added. WhatsApp will be sent in 6 hours.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', paddingTop: '16px',
              borderTop: `1px solid ${T.border}`, marginTop: '16px' }}>
              <button onClick={() => setPanelOpen(false)}
                style={{ flex: 1, background: T.bgElevated, border: `1px solid ${T.border}`,
                  borderRadius: '7px', padding: '9px', fontSize: '13px',
                  color: T.txSecondary, cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={addPatient} disabled={adding}
                style={{ flex: 2, background: adding ? T.tealMid : T.teal, color: '#fff',
                  border: 'none', borderRadius: '7px', padding: '9px',
                  fontSize: '13px', fontWeight: 500, cursor: adding ? 'not-allowed' : 'pointer' }}>
                {adding ? 'Adding…' : 'Add patient'}
              </button>
            </div>
          </div>
        </>
      )}
    </AppShell>
  )
}
