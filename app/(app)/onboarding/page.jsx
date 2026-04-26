'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

// ─── Design tokens ────────────────────────────────────────────────────────────
const T = {
  bgBase:     '#0F1117',
  bgSurface:  '#181C26',
  bgElevated: '#1E2333',
  bgHover:    '#242840',
  border:     '#2A2F42',
  txPrimary:  '#E8EAF2',
  txSecondary:'#7B82A0',
  txMuted:    '#4E5470',
  teal:       '#1FB8A0',
  tealDim:    '#0E3530',
  red:        '#E05050',
  redDim:     '#3A1010',
  green:      '#5DBE6E',
  greenDim:   '#0E2E14',
}

// ─── Default templates ────────────────────────────────────────────────────────
const DEFAULT_TEMPLATES = {
  pre_screen_ask:    'Hi {{name}}, how was your visit to {{clinic}} today? Reply with a number from 1 (poor) to 5 (excellent).',
  google_review_link:'Thank you! We\'re glad you had a good experience. Could you leave us a quick Google review? {{link}}',
  feedback_form_link:'We\'re sorry your visit wasn\'t perfect. Your feedback helps us improve — please share what happened: {{form_link}}',
  thank_you_base:    'Thank you for leaving us a review! We really appreciate it. 🌟',
  thank_you_premium: 'Thank you for your review! Here\'s your reward: {{coupon_code}}. Valid for {{reward_details}}.',
}

const TEMPLATE_LABELS = {
  pre_screen_ask:    'Pre-screen (sent after each visit)',
  google_review_link:'Google review link (sent for 3–5 star replies)',
  feedback_form_link:'Feedback form link (sent for 1–2 star replies)',
  thank_you_base:    'Thank you — base plan',
  thank_you_premium: 'Thank you + reward — premium plan',
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const S = {
  page: {
    background: T.bgBase,
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '40px 20px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px',
    color: T.txPrimary,
  },
  shell: { width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '24px' },
  brandRow: { display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '4px' },
  brandMark: {
    width: '26px', height: '26px', borderRadius: '7px', background: T.teal,
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  brandName: { fontSize: '15px', fontWeight: 500, color: T.txPrimary },
  // Step indicator
  stepRow: { display: 'flex', alignItems: 'center', gap: '4px' },
  stepDotActive: {
    width: '6px', height: '6px', borderRadius: '50%', background: T.teal,
  },
  stepDotDone: {
    width: '6px', height: '6px', borderRadius: '50%', background: T.teal, opacity: 0.4,
  },
  stepDotPending: {
    width: '6px', height: '6px', borderRadius: '50%', background: T.border,
  },
  stepLine: { flex: 1, height: '1px', background: T.border },
  stepLabel: { fontSize: '11px', color: T.txMuted, marginLeft: '4px' },
  // Card
  card: {
    background: T.bgSurface,
    border: `1px solid ${T.border}`,
    borderRadius: '12px',
    padding: '28px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  cardHead: { display: 'flex', flexDirection: 'column', gap: '6px' },
  cardTitle: { fontSize: '17px', fontWeight: 500, color: T.txPrimary },
  cardSubtitle: { fontSize: '13px', color: T.txSecondary, lineHeight: 1.6 },
  // Form
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: {
    fontSize: '10px', fontWeight: 500, textTransform: 'uppercase',
    letterSpacing: '0.06em', color: T.txMuted,
  },
  input: {
    background: T.bgElevated, border: `1px solid ${T.border}`,
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: T.txPrimary, outline: 'none', width: '100%',
  },
  inputFocused: {
    background: T.bgElevated, border: `1px solid ${T.teal}`,
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: T.txPrimary, outline: 'none', width: '100%',
  },
  textarea: {
    background: T.bgElevated, border: `1px solid ${T.border}`,
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: T.txPrimary, outline: 'none', width: '100%',
    resize: 'vertical', minHeight: '72px', lineHeight: 1.6,
  },
  textareaFocused: {
    background: T.bgElevated, border: `1px solid ${T.teal}`,
    borderRadius: '7px', padding: '7px 11px',
    fontSize: '13px', color: T.txPrimary, outline: 'none', width: '100%',
    resize: 'vertical', minHeight: '72px', lineHeight: 1.6,
  },
  helper: { fontSize: '11px', color: T.txSecondary, lineHeight: 1.5 },
  hint: {
    background: T.bgElevated, borderLeft: `2px solid ${T.teal}`,
    borderRadius: '7px', padding: '9px 11px',
    fontSize: '11px', color: T.txSecondary, lineHeight: 1.6,
  },
  hintError: {
    background: T.redDim, border: `1px solid #5A2020`,
    borderRadius: '7px', padding: '9px 11px',
    fontSize: '11px', color: T.red, lineHeight: 1.5,
  },
  hintSuccess: {
    background: T.greenDim, border: `1px solid #1E5C28`,
    borderRadius: '7px', padding: '9px 11px',
    fontSize: '11px', color: T.green, lineHeight: 1.5,
  },
  // Buttons
  btnRow: { display: 'flex', gap: '10px', justifyContent: 'flex-end', paddingTop: '4px' },
  btnPrimary: {
    background: T.teal, color: '#fff', border: 'none',
    borderRadius: '7px', padding: '9px 20px',
    fontSize: '13px', fontWeight: 500, cursor: 'pointer',
  },
  btnSecondary: {
    background: T.bgElevated, color: T.txSecondary,
    border: `1px solid ${T.border}`,
    borderRadius: '7px', padding: '9px 20px',
    fontSize: '13px', fontWeight: 400, cursor: 'pointer',
  },
  btnGhost: {
    background: 'transparent', color: T.txMuted,
    border: `1px solid ${T.border}`,
    borderRadius: '7px', padding: '9px 20px',
    fontSize: '13px', cursor: 'pointer',
  },
  // Toggle
  toggleRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '11px', background: T.bgElevated,
    border: `1px solid ${T.border}`, borderRadius: '7px',
  },
  toggleLabel: { fontSize: '13px', color: T.txPrimary },
  toggleSub: { fontSize: '11px', color: T.txSecondary, marginTop: '2px' },
  // Staff invite row
  inviteRow: {
    display: 'flex', gap: '8px', alignItems: 'center',
  },
  // Summary item
  summaryItem: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '11px', background: T.bgElevated,
    border: `1px solid ${T.border}`, borderRadius: '7px',
    fontSize: '13px',
  },
  summaryKey: { color: T.txMuted, fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' },
  summaryVal: { color: T.txPrimary, marginTop: '3px' },
}

const STEPS = ['Welcome', 'Clinic', 'Branch', 'WhatsApp', 'Templates', 'Staff', 'Done']

// ─── Component ────────────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [focused, setFocused] = useState(null)

  // IDs saved after each step's API call
  const [clinicId, setClinicId] = useState(null)
  const [branchId, setBranchId] = useState(null)

  // Step 2: Clinic
  const [clinic, setClinic] = useState({ name: '', address: '', phone: '', ownerName: '', multiBranch: false })
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState(null)
  const logoRef = useRef(null)

  // Step 3: Branch
  const [branch, setBranch] = useState({ name: '', address: '', whatsappNumber: '', googleReviewUrl: '' })

  // Step 4: WATI
  const [wati, setWati] = useState({ apiEndpoint: '', accessToken: '' })
  const [watiStatus, setWatiStatus] = useState(null) // null | 'testing' | 'ok' | 'error'

  // Step 5: Templates
  const [templates, setTemplates] = useState({ ...DEFAULT_TEMPLATES })

  // Step 6: Staff
  const [staffEmails, setStaffEmails] = useState([''])
  const [invitedCount, setInvitedCount] = useState(0)

  function iF(field) { return focused === field ? S.inputFocused : S.input }
  function tF(field) { return focused === field ? S.textareaFocused : S.textarea }

  function handleLogoChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  // ── Step 2: Save clinic ──────────────────────────────────────────────────
  async function saveClinic() {
    if (!clinic.name.trim()) { setError('Clinic name is required.'); return false }
    if (!clinic.ownerName.trim()) { setError('Your name is required.'); return false }
    setError('')
    setLoading(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return false }

    let logoUrl = null
    if (logoFile) {
      const ext = logoFile.name.split('.').pop()
      const path = `logos/${user.id}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('clinic-assets')
        .upload(path, logoFile, { upsert: true })
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('clinic-assets').getPublicUrl(path)
        logoUrl = urlData.publicUrl
      }
    }

    const res = await fetch('/api/onboarding/clinic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: clinic.name.trim(),
        address: clinic.address.trim(),
        phone: clinic.phone.trim(),
        logoUrl,
        multiBranch: clinic.multiBranch,
        ownerName: clinic.ownerName.trim(),
        ownerEmail: user.email,
        userId: user.id,
      }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Could not save clinic. Try again.'); setLoading(false); return false }

    setClinicId(data.clinicId)
    setLoading(false)
    return true
  }

  // ── Step 3: Save branch ──────────────────────────────────────────────────
  async function saveBranch() {
    if (!branch.name.trim()) { setError('Branch name is required.'); return false }
    if (!branch.whatsappNumber.trim()) { setError('WhatsApp number is required.'); return false }
    setError('')
    setLoading(true)

    const res = await fetch('/api/onboarding/branch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clinicId,
        name: branch.name.trim(),
        address: branch.address.trim(),
        whatsappNumber: branch.whatsappNumber.trim(),
        googleReviewUrl: branch.googleReviewUrl.trim(),
      }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Could not save branch. Try again.'); setLoading(false); return false }

    setBranchId(data.branchId)
    setLoading(false)
    return true
  }

  // ── Step 4: Save WATI config ─────────────────────────────────────────────
  async function saveWati() {
    if (!branchId) { setError('Branch not saved yet.'); return false }
    setError('')
    setLoading(true)

    const res = await fetch('/api/onboarding/branch', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId,
        watiApiEndpoint: wati.apiEndpoint.trim(),
        watiAccessToken: wati.accessToken.trim(),
        whatsappStatus: wati.apiEndpoint && watiStatus === 'ok' ? 'connected' : 'disconnected',
      }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Could not save WATI config.'); setLoading(false); return false }
    setLoading(false)
    return true
  }

  // ── Step 4: Test WATI connection ─────────────────────────────────────────
  async function testWati() {
    if (!wati.apiEndpoint.trim() || !wati.accessToken.trim()) {
      setError('Enter both API endpoint and access token first.')
      return
    }
    setError('')
    setWatiStatus('testing')
    const res = await fetch('/api/onboarding/wati-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiEndpoint: wati.apiEndpoint.trim(), accessToken: wati.accessToken.trim() }),
    })
    const data = await res.json()
    setWatiStatus(data.ok ? 'ok' : 'error')
    if (!data.ok) setError(data.error || 'Connection failed. Check your WATI credentials.')
  }

  // ── Step 5: Save templates ───────────────────────────────────────────────
  async function saveTemplates() {
    if (!branchId) { setError('Branch not saved yet.'); return false }
    setError('')
    setLoading(true)

    const res = await fetch('/api/onboarding/branch', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ branchId, messageTemplates: templates }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Could not save templates.'); setLoading(false); return false }
    setLoading(false)
    return true
  }

  // ── Step 6: Invite staff ─────────────────────────────────────────────────
  async function inviteStaff() {
    const valid = staffEmails.filter(e => e.trim() && e.includes('@'))
    if (!valid.length) return true // skippable
    setLoading(true)

    const res = await fetch('/api/onboarding/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emails: valid, branchId, clinicId }),
    })
    const data = await res.json()
    setInvitedCount(data.invited || 0)
    setLoading(false)
    return true
  }

  // ── Mark onboarding complete ─────────────────────────────────────────────
  async function completeOnboarding() {
    if (!clinicId) return
    await fetch('/api/onboarding/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicId }),
    })
    router.push('/dashboard')
  }

  // ── Step navigation ──────────────────────────────────────────────────────
  async function next() {
    let ok = true
    if (step === 1) ok = await saveClinic()
    else if (step === 2) ok = await saveBranch()
    else if (step === 3) ok = await saveWati()
    else if (step === 4) ok = await saveTemplates()
    else if (step === 5) ok = await inviteStaff()
    else if (step === 6) { await completeOnboarding(); return }
    if (ok) { setError(''); setStep(s => s + 1) }
  }

  function back() { setError(''); setStep(s => s - 1) }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div style={S.page}>
      <div style={S.shell}>
        {/* Brand */}
        <div style={S.brandRow}>
          <div style={S.brandMark}>
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 2h5a3 3 0 0 1 0 6H3V2z" />
              <path d="M3 8h2.5l3 4" />
            </svg>
          </div>
          <span style={S.brandName}>Reprise</span>
          <span style={{ color: T.txMuted, fontSize: '11px', marginLeft: '4px' }}>· setup</span>
        </div>

        {/* Step indicator */}
        {step > 0 && step < 6 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {STEPS.slice(1, 6).map((label, i) => {
              const idx = i + 1
              const isDone = step > idx
              const isActive = step === idx
              return (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: i < 4 ? 1 : 0 }}>
                  <div style={isActive ? S.stepDotActive : isDone ? S.stepDotDone : S.stepDotPending} />
                  {isActive && <span style={{ fontSize: '11px', color: T.teal, fontWeight: 500 }}>{label}</span>}
                  {i < 4 && <div style={S.stepLine} />}
                </div>
              )
            })}
          </div>
        )}

        {/* ── Step 0: Welcome ── */}
        {step === 0 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Welcome to Reprise</p>
              <p style={S.cardSubtitle}>
                Let&apos;s get your clinic set up. It takes about 5 minutes.
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                ['1', 'Clinic details', 'Name, logo, and contact info'],
                ['2', 'Your first branch', 'WhatsApp number and Google Review link'],
                ['3', 'WhatsApp connection', 'Connect your WATI account'],
                ['4', 'Message templates', 'Review and edit the 5 default messages'],
                ['5', 'Invite staff', 'Add receptionists (optional — skip if you like)'],
              ].map(([n, title, sub]) => (
                <div key={n} style={{ display: 'flex', gap: '12px', padding: '11px', background: T.bgElevated, border: `1px solid ${T.border}`, borderRadius: '7px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 500, color: T.teal, flexShrink: 0, width: '16px', textAlign: 'right' }}>{n}</span>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500 }}>{title}</p>
                    <p style={{ fontSize: '11px', color: T.txSecondary, marginTop: '2px' }}>{sub}</p>
                  </div>
                </div>
              ))}
            </div>
            <div style={S.btnRow}>
              <button style={S.btnPrimary} onClick={() => setStep(1)}>Start setup</button>
            </div>
          </div>
        )}

        {/* ── Step 1: Clinic details ── */}
        {step === 1 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Clinic details</p>
              <p style={S.cardSubtitle}>Tell us about your clinic. This appears in your WhatsApp messages.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={S.inputGroup}>
                <label style={S.label}>Your name *</label>
                <input style={iF('ownerName')} placeholder="Dr. Priya Sharma"
                  value={clinic.ownerName}
                  onChange={e => setClinic(c => ({ ...c, ownerName: e.target.value }))}
                  onFocus={() => setFocused('ownerName')} onBlur={() => setFocused(null)} />
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Clinic name *</label>
                <input style={iF('clinicName')} placeholder="Sharma Dental Clinic"
                  value={clinic.name}
                  onChange={e => setClinic(c => ({ ...c, name: e.target.value }))}
                  onFocus={() => setFocused('clinicName')} onBlur={() => setFocused(null)} />
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Clinic phone</label>
                <input style={iF('clinicPhone')} placeholder="+91 98765 43210"
                  value={clinic.phone}
                  onChange={e => setClinic(c => ({ ...c, phone: e.target.value }))}
                  onFocus={() => setFocused('clinicPhone')} onBlur={() => setFocused(null)} />
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Address</label>
                <input style={iF('clinicAddress')} placeholder="123 MG Road, Bengaluru, Karnataka"
                  value={clinic.address}
                  onChange={e => setClinic(c => ({ ...c, address: e.target.value }))}
                  onFocus={() => setFocused('clinicAddress')} onBlur={() => setFocused(null)} />
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Clinic logo</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {logoPreview && (
                    <img src={logoPreview} alt="logo" style={{ width: '40px', height: '40px', borderRadius: '7px', objectFit: 'cover', border: `1px solid ${T.border}` }} />
                  )}
                  <button type="button" style={S.btnSecondary}
                    onClick={() => logoRef.current?.click()}>
                    {logoFile ? 'Change logo' : 'Upload logo'}
                  </button>
                  <input ref={logoRef} type="file" accept="image/*" style={{ display: 'none' }}
                    onChange={handleLogoChange} />
                </div>
                <p style={S.helper}>PNG or JPG, square preferred. Used in reports and emails.</p>
              </div>

              <div style={S.toggleRow}>
                <div>
                  <p style={S.toggleLabel}>Multiple branches</p>
                  <p style={S.toggleSub}>Turn on if your clinic has more than one location</p>
                </div>
                <Toggle value={clinic.multiBranch} onChange={v => setClinic(c => ({ ...c, multiBranch: v }))} />
              </div>
            </div>

            {error && <div style={S.hintError}>{error}</div>}
            <div style={S.btnRow}>
              <button style={S.btnSecondary} onClick={back}>Back</button>
              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} onClick={next} disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Branch ── */}
        {step === 2 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Your first branch</p>
              <p style={S.cardSubtitle}>Add the WhatsApp number Reprise will use to send messages, and your Google Review link.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={S.inputGroup}>
                <label style={S.label}>Branch name *</label>
                <input style={iF('branchName')} placeholder="Main clinic" value={branch.name}
                  onChange={e => setBranch(b => ({ ...b, name: e.target.value }))}
                  onFocus={() => setFocused('branchName')} onBlur={() => setFocused(null)} />
                <p style={S.helper}>E.g. "Main clinic" or the area name. Patients won&apos;t see this.</p>
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>WhatsApp number *</label>
                <input style={iF('branchWA')} placeholder="+91 98765 43210" value={branch.whatsappNumber}
                  onChange={e => setBranch(b => ({ ...b, whatsappNumber: e.target.value }))}
                  onFocus={() => setFocused('branchWA')} onBlur={() => setFocused(null)} />
                <p style={S.helper}>This is the number connected to WATI. Include country code (+91).</p>
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Google Review URL *</label>
                <input style={iF('branchGR')} placeholder="https://g.page/r/YOUR_CLINIC/review"
                  value={branch.googleReviewUrl}
                  onChange={e => setBranch(b => ({ ...b, googleReviewUrl: e.target.value }))}
                  onFocus={() => setFocused('branchGR')} onBlur={() => setFocused(null)} />
                <p style={S.helper}>
                  Find this in Google Business Profile → Get more reviews → Copy link.
                </p>
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Branch address</label>
                <input style={iF('branchAddr')} placeholder="123 MG Road, Bengaluru" value={branch.address}
                  onChange={e => setBranch(b => ({ ...b, address: e.target.value }))}
                  onFocus={() => setFocused('branchAddr')} onBlur={() => setFocused(null)} />
              </div>
            </div>

            {error && <div style={S.hintError}>{error}</div>}
            <div style={S.btnRow}>
              <button style={S.btnSecondary} onClick={back}>Back</button>
              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} onClick={next} disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3: WATI ── */}
        {step === 3 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Connect WhatsApp (WATI)</p>
              <p style={S.cardSubtitle}>
                Reprise sends messages via WATI. You&apos;ll need a WATI account with your clinic&apos;s WhatsApp number connected.
              </p>
            </div>

            <div style={S.hint}>
              <strong style={{ color: T.txPrimary }}>Where to find these:</strong> Log in to WATI → Settings → API. Copy the &quot;API Endpoint&quot; and &quot;Access Token&quot; from there.
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={S.inputGroup}>
                <label style={S.label}>API endpoint</label>
                <input style={iF('watiEndpoint')}
                  placeholder="https://live-mt-server.wati.io/123456"
                  value={wati.apiEndpoint}
                  onChange={e => setWati(w => ({ ...w, apiEndpoint: e.target.value }))}
                  onFocus={() => setFocused('watiEndpoint')} onBlur={() => setFocused(null)} />
              </div>

              <div style={S.inputGroup}>
                <label style={S.label}>Access token</label>
                <input style={iF('watiToken')} type="password"
                  placeholder="••••••••••••••••"
                  value={wati.accessToken}
                  onChange={e => setWati(w => ({ ...w, accessToken: e.target.value }))}
                  onFocus={() => setFocused('watiToken')} onBlur={() => setFocused(null)} />
              </div>

              {/* Test connection */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  type="button"
                  style={{ ...S.btnSecondary, opacity: watiStatus === 'testing' ? 0.7 : 1 }}
                  onClick={testWati}
                  disabled={watiStatus === 'testing'}
                >
                  {watiStatus === 'testing' ? 'Testing...' : 'Test connection'}
                </button>
                {watiStatus === 'ok' && (
                  <span style={{ fontSize: '11px', color: T.green }}>✓ Connected</span>
                )}
                {watiStatus === 'error' && (
                  <span style={{ fontSize: '11px', color: T.red }}>✗ Failed</span>
                )}
              </div>
            </div>

            {error && <div style={S.hintError}>{error}</div>}

            <div style={S.hint}>
              Don&apos;t have WATI yet? You can skip this step and come back to it in Settings. Reprise won&apos;t send messages until WATI is connected.
            </div>

            <div style={S.btnRow}>
              <button style={S.btnSecondary} onClick={back}>Back</button>
              <button style={S.btnGhost} onClick={() => { setError(''); setStep(s => s + 1) }}>Skip for now</button>
              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} onClick={next} disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 4: Templates ── */}
        {step === 4 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Message templates</p>
              <p style={S.cardSubtitle}>
                These are the WhatsApp messages Reprise sends automatically. You can edit them — just keep the <code style={{ background: T.bgHover, padding: '1px 4px', borderRadius: '3px', fontSize: '11px' }}>&#123;&#123;variables&#125;&#125;</code> intact.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {Object.entries(templates).map(([key, value]) => (
                <div key={key} style={S.inputGroup}>
                  <label style={S.label}>{TEMPLATE_LABELS[key]}</label>
                  <textarea
                    style={tF(key)}
                    value={value}
                    onChange={e => setTemplates(t => ({ ...t, [key]: e.target.value }))}
                    onFocus={() => setFocused(key)} onBlur={() => setFocused(null)}
                  />
                </div>
              ))}
            </div>

            <div style={S.hint}>
              Variables: <code style={{ fontSize: '11px' }}>&#123;&#123;name&#125;&#125;</code> = patient name, <code style={{ fontSize: '11px' }}>&#123;&#123;clinic&#125;&#125;</code> = clinic name, <code style={{ fontSize: '11px' }}>&#123;&#123;link&#125;&#125;</code> = Google Review URL, <code style={{ fontSize: '11px' }}>&#123;&#123;form_link&#125;&#125;</code> = feedback form URL, <code style={{ fontSize: '11px' }}>&#123;&#123;coupon_code&#125;&#125;</code> = reward code.
            </div>

            {error && <div style={S.hintError}>{error}</div>}
            <div style={S.btnRow}>
              <button style={S.btnSecondary} onClick={back}>Back</button>
              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} onClick={next} disabled={loading}>
                {loading ? 'Saving...' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 5: Staff ── */}
        {step === 5 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Invite staff</p>
              <p style={S.cardSubtitle}>
                Add your receptionists. They&apos;ll receive an email invite to create their Reprise account. You can skip this and add staff later in Settings.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {staffEmails.map((email, i) => (
                <div key={i} style={S.inviteRow}>
                  <input
                    style={{ ...iF(`staff_${i}`), flex: 1 }}
                    type="email"
                    placeholder="receptionist@clinic.com"
                    value={email}
                    onChange={e => {
                      const next = [...staffEmails]
                      next[i] = e.target.value
                      setStaffEmails(next)
                    }}
                    onFocus={() => setFocused(`staff_${i}`)} onBlur={() => setFocused(null)}
                  />
                  {staffEmails.length > 1 && (
                    <button type="button"
                      style={{ ...S.btnGhost, padding: '7px 10px', fontSize: '11px' }}
                      onClick={() => setStaffEmails(staffEmails.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button type="button" style={{ ...S.btnGhost, alignSelf: 'flex-start' }}
                onClick={() => setStaffEmails([...staffEmails, ''])}>
                + Add another
              </button>
            </div>

            <div style={S.hint}>
              Invited staff will sign in with their email and will only see the patient dashboard — not analytics, settings, or billing.
            </div>

            {invitedCount > 0 && (
              <div style={S.hintSuccess}>
                {invitedCount} invite{invitedCount > 1 ? 's' : ''} sent.
              </div>
            )}

            {error && <div style={S.hintError}>{error}</div>}
            <div style={S.btnRow}>
              <button style={S.btnSecondary} onClick={back}>Back</button>
              <button style={S.btnGhost} onClick={() => { setError(''); setStep(s => s + 1) }}>Skip</button>
              <button style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} onClick={next} disabled={loading}>
                {loading ? 'Sending invites...' : 'Send invites & continue'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 6: Done ── */}
        {step === 6 && (
          <div style={S.card}>
            <div style={S.cardHead}>
              <p style={S.cardTitle}>Setup complete</p>
              <p style={S.cardSubtitle}>
                Here&apos;s a summary of what you configured. You can update anything later in Settings.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <SummaryRow label="Clinic" value={clinic.name || '—'} />
              <SummaryRow label="Owner" value={clinic.ownerName || '—'} />
              <SummaryRow label="Branch" value={branch.name || '—'} />
              <SummaryRow label="WhatsApp number" value={branch.whatsappNumber || '—'} />
              <SummaryRow label="Google Review URL" value={branch.googleReviewUrl ? 'Set ✓' : 'Not set'} />
              <SummaryRow label="WATI" value={watiStatus === 'ok' ? 'Connected ✓' : 'Not connected yet'} />
              <SummaryRow label="Templates" value="5 templates saved ✓" />
            </div>

            <div style={S.hint}>
              Next step: add your first patient in the dashboard. Reprise will send them a WhatsApp message 6 hours later.
            </div>

            <div style={S.btnRow}>
              <button style={S.btnPrimary} onClick={completeOnboarding}>
                Go to dashboard →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Small helpers ─────────────────────────────────────────────────────────────
function Toggle({ value, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      style={{
        width: '40px', height: '22px', borderRadius: '11px',
        background: value ? T.teal : T.border,
        border: 'none', cursor: 'pointer', position: 'relative',
        transition: 'background 150ms',
        flexShrink: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: '3px',
        left: value ? '20px' : '3px',
        width: '16px', height: '16px', borderRadius: '50%',
        background: '#fff',
        transition: 'left 150ms',
      }} />
    </button>
  )
}

function SummaryRow({ label, value }) {
  return (
    <div style={S.summaryItem}>
      <div>
        <p style={S.summaryKey}>{label}</p>
        <p style={S.summaryVal}>{value}</p>
      </div>
    </div>
  )
}
