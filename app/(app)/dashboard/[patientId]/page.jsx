'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import AppShell from '@/components/AppShell'

const T = {
  bgBase:     '#0F1117', bgSurface: '#181C26', bgElevated: '#1E2333',
  border:     '#2A2F42', borderSub: '#222638',
  txPrimary:  '#E8EAF2', txSecondary: '#7B82A0', txMuted: '#4E5470',
  teal:       '#1FB8A0', tealDim: '#0E3530', tealMid: '#155F54',
  red:        '#E05050', redDim: '#3A1010',
  green:      '#5DBE6E', greenDim: '#0E2E14',
  amber:      '#E09B2B', amberDim: '#3A2A0A',
}

function fmtTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

const ROUTE_LABELS = {
  google:        { label: 'Routed to Google Review', color: T.teal },
  feedback_form: { label: 'Routed to feedback form (1–2 star)', color: T.amber },
  pending:       { label: 'Awaiting reply', color: T.txMuted },
}

export default function PatientDetailPage() {
  const router = useRouter()
  const { patientId } = useParams()
  const [patient,  setPatient]  = useState(null)
  const [messages, setMessages] = useState([])
  const [screenshots, setScreenshots] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/patients/${patientId}`)
        if (res.ok) {
          const data = await res.json()
          setPatient(data.patient)
          setMessages(data.messages || [])
          setScreenshots(data.screenshots || [])
        }
      } catch (_) {}
      setLoading(false)
    }
    load()
  }, [patientId])

  if (loading) {
    return (
      <AppShell>
        <div style={{ padding: '60px', textAlign: 'center', color: T.txMuted }}>Loading…</div>
      </AppShell>
    )
  }

  if (!patient) {
    return (
      <AppShell>
        <div style={{ padding: '60px', textAlign: 'center', color: T.txMuted }}>Patient not found.</div>
      </AppShell>
    )
  }

  const timelineItems = buildTimeline(patient, messages, screenshots)

  return (
    <AppShell>
      <div style={{ padding: '24px', maxWidth: '760px', margin: '0 auto' }}>

        {/* Back */}
        <button onClick={() => router.push('/dashboard')}
          style={{ background: 'none', border: 'none', color: T.txSecondary, cursor: 'pointer',
            fontSize: '13px', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '20px',
            padding: 0 }}>
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 2L4 6.5 8 11" />
          </svg>
          Back to patients
        </button>

        {/* Patient header */}
        <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
          borderRadius: '12px', padding: '20px 24px', marginBottom: '16px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: '20px', fontWeight: 500, marginBottom: '6px' }}>{patient.name}</p>
            <p style={{ fontSize: '13px', color: T.txSecondary }}>{patient.phone}</p>
            <p style={{ fontSize: '11px', color: T.txMuted, marginTop: '4px' }}>
              Added {fmtTime(patient.created_at)}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
            {patient.sentiment_score && (
              <div style={{ background: ratingBg(patient.sentiment_score),
                border: `1px solid ${ratingBorder(patient.sentiment_score)}`,
                borderRadius: '7px', padding: '6px 12px',
                fontSize: '14px', fontWeight: 500, color: ratingColor(patient.sentiment_score) }}>
                {'★'.repeat(patient.sentiment_score)} {patient.sentiment_score}/5
              </div>
            )}
            {patient.routed_to && patient.routed_to !== 'pending' && (
              <div style={{ fontSize: '11px', color: ROUTE_LABELS[patient.routed_to]?.color || T.txMuted }}>
                {ROUTE_LABELS[patient.routed_to]?.label}
              </div>
            )}
            <ReviewBadge status={patient.review_status} />
          </div>
        </div>

        {/* Timeline */}
        <div style={{ background: T.bgSurface, border: `1px solid ${T.border}`,
          borderRadius: '12px', padding: '20px 24px' }}>
          <p style={{ fontSize: '13px', fontWeight: 500, marginBottom: '20px', color: T.txSecondary,
            textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '10px' }}>
            Timeline
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
            {timelineItems.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: '16px', paddingBottom: '20px',
                position: 'relative' }}>
                {/* Connector line */}
                {i < timelineItems.length - 1 && (
                  <div style={{ position: 'absolute', left: '11px', top: '24px',
                    bottom: 0, width: '1px', background: T.borderSub }} />
                )}
                {/* Dot */}
                <div style={{ width: '22px', height: '22px', borderRadius: '50%',
                  background: item.dotBg || T.bgElevated,
                  border: `2px solid ${item.dotColor || T.border}`,
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  zIndex: 1 }}>
                  <span style={{ fontSize: '9px' }}>{item.icon}</span>
                </div>
                {/* Content */}
                <div style={{ flex: 1, paddingTop: '2px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: item.titleColor || T.txPrimary,
                    marginBottom: '2px' }}>
                    {item.title}
                  </p>
                  {item.sub && (
                    <p style={{ fontSize: '11px', color: T.txSecondary, lineHeight: 1.5 }}>{item.sub}</p>
                  )}
                  <p style={{ fontSize: '11px', color: T.txMuted, marginTop: '3px' }}>
                    {fmtTime(item.time)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  )
}

function buildTimeline(patient, messages, screenshots) {
  const items = []

  items.push({
    title: 'Patient added',
    sub: `Added to Reprise`,
    time: patient.created_at,
    dotColor: T.teal, dotBg: T.tealDim, icon: '✓',
  })

  if (patient.send_scheduled_at) {
    const isPast = new Date(patient.send_scheduled_at) <= new Date()
    items.push({
      title: isPast ? 'WhatsApp pre-screen sent' : 'WhatsApp scheduled',
      sub: isPast
        ? `"How was your visit?" message sent`
        : `Scheduled for ${new Date(patient.send_scheduled_at).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}`,
      time: patient.sent_at || patient.send_scheduled_at,
      dotColor: isPast ? T.teal : T.txMuted,
      dotBg: isPast ? T.tealDim : T.bgElevated,
      icon: '↗',
    })
  }

  if (patient.sentiment_score) {
    items.push({
      title: `Patient replied: ${patient.sentiment_score}/5 stars`,
      sub: patient.routed_to === 'google'
        ? 'Google Review link sent'
        : patient.routed_to === 'feedback_form'
          ? 'Feedback form link sent (complaint path)'
          : 'Reply received',
      time: messages.find(m => m.direction === 'inbound' && m.message_type === 'text')?.sent_at,
      dotColor: patient.sentiment_score >= 3 ? T.green : T.amber,
      dotBg: patient.sentiment_score >= 3 ? T.greenDim : T.amberDim,
      icon: '★',
    })
  }

  screenshots.forEach(sc => {
    const statusMap = {
      auto_verified: { title: 'Screenshot auto-verified', color: T.green, bg: T.greenDim, icon: '✓' },
      needs_review:  { title: 'Screenshot needs manual review', color: T.amber, bg: T.amberDim, icon: '?' },
      rejected:      { title: 'Screenshot rejected', color: T.red, bg: T.redDim, icon: '✗' },
      pending:       { title: 'Screenshot received — checking…', color: T.txMuted, bg: T.bgElevated, icon: '…' },
    }
    const s = statusMap[sc.status] || statusMap.pending
    items.push({
      title: s.title,
      sub: sc.note || sc.ai_check_reason || null,
      time: sc.created_at,
      dotColor: s.color, dotBg: s.bg, titleColor: s.color, icon: s.icon,
    })
  })

  if (patient.thank_you_sent) {
    items.push({
      title: 'Thank-you WhatsApp sent',
      sub: patient.coupon_code ? `Reward issued: ${patient.coupon_code}` : null,
      time: patient.verified_at,
      dotColor: T.green, dotBg: T.greenDim, icon: '🎉',
    })
  }

  return items
}

function ratingColor(s) { return s >= 4 ? T.green : s === 3 ? T.amber : T.red }
function ratingBg(s)    { return s >= 4 ? T.greenDim : s === 3 ? T.amberDim : '#3A1010' }
function ratingBorder(s){ return s >= 4 ? '#1E5C28' : s === 3 ? '#6B4B10' : '#5A2020' }

function ReviewBadge({ status }) {
  const map = {
    pending:       { label: 'Pending',        color: T.txMuted,    bg: T.bgElevated },
    auto_verified: { label: 'Auto-verified ✓', color: T.green,      bg: T.greenDim },
    needs_review:  { label: 'Needs review',   color: T.amber,      bg: T.amberDim },
    verified:      { label: 'Verified ✓',     color: T.green,      bg: T.greenDim },
    rejected:      { label: 'Rejected',        color: T.red,        bg: T.redDim },
    submitted:     { label: 'Submitted',       color: T.teal,       bg: T.tealDim },
  }
  const s = map[status] || map.pending
  return (
    <span style={{ background: s.bg, color: s.color, borderRadius: '6px',
      padding: '4px 10px', fontSize: '11px', fontWeight: 500 }}>
      {s.label}
    </span>
  )
}

const T_colors = T
