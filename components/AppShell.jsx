'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase'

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
  gold:       '#F5C842',
  goldDim:    '#1E1800',
}

const NAV_TABS = [
  { label: 'Patients',    href: '/dashboard',    icon: <GridIcon /> },
  { label: 'Screenshots', href: '/screenshots',  icon: <ImageIcon /> },
  { label: 'Feedback',    href: '/feedback',     icon: <MsgIcon /> },
  { label: 'Insights',    href: '/insights',     icon: <ChartIcon /> },
]

export default function AppShell({ children }) {
  const router   = useRouter()
  const pathname = usePathname()
  const [user,    setUser]    = useState(null)
  const [branch,  setBranch]  = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user: u } } = await supabase.auth.getUser()
      if (!u) { router.push('/login'); return }

      // Load user record + branch
      const { data: userRec } = await supabase
        .from('users')
        .select('id, name, role, clinic_id, branch_id')
        .eq('id', u.id)
        .single()

      if (userRec?.branch_id) {
        const { data: br } = await supabase
          .from('branches')
          .select('id, name')
          .eq('id', userRec.branch_id)
          .single()
        setBranch(br)
      }

      setUser({ ...u, ...userRec })
      setLoading(false)
    }
    load()
  }, [router])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div style={{ background: T.bgBase, minHeight: '100vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontFamily: 'system-ui', fontSize: '13px', color: T.txSecondary }}>
        Loading...
      </div>
    )
  }

  const activeTab = NAV_TABS.find(t => {
    if (t.href === '/dashboard') return pathname === '/dashboard' || pathname.startsWith('/dashboard/')
    return pathname === t.href || pathname.startsWith(t.href + '/')
  })

  return (
    <div style={{ background: T.bgBase, minHeight: '100vh', fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px', color: T.txPrimary, display: 'flex', flexDirection: 'column' }}>

      {/* ── Topbar ── */}
      <div style={{ background: T.bgSurface, borderBottom: `1px solid ${T.border}`,
        padding: '0 24px', height: '52px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: T.teal,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#fff"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 2h5a3 3 0 0 1 0 6H3V2z" /><path d="M3 8h2.5l3 4" />
            </svg>
          </div>
          <span style={{ fontSize: '15px', fontWeight: 500 }}>Reprise</span>
          <span style={{ fontSize: '12px', color: T.txSecondary, marginLeft: '2px' }}>
            · Google Review Manager
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {branch && (
            <div style={{ background: T.bgElevated, border: `1px solid ${T.border}`,
              borderRadius: '7px', padding: '5px 11px', fontSize: '12px', color: T.txPrimary }}>
              {branch.name}
            </div>
          )}
          {user?.role && (
            <div style={{ background: T.tealDim, border: `1px solid ${T.tealMid}`,
              borderRadius: '7px', padding: '4px 10px', fontSize: '11px', color: T.teal, fontWeight: 500 }}>
              {user.role}
            </div>
          )}
          <span style={{ fontSize: '11px', color: T.txSecondary }}>
            {user?.name || user?.email}
          </span>
          <button onClick={signOut} style={{ background: T.bgElevated, border: `1px solid ${T.border}`,
            borderRadius: '7px', padding: '5px 12px', fontSize: '11px', color: T.txSecondary,
            cursor: 'pointer' }}>
            Sign out
          </button>
        </div>
      </div>

      {/* ── Nav tabs ── */}
      <div style={{ background: T.bgSurface, borderBottom: `1px solid ${T.border}`,
        padding: '0 24px', display: 'flex', flexShrink: 0 }}>
        {NAV_TABS.map(tab => {
          const isActive = activeTab?.href === tab.href
          return (
            <button key={tab.href} onClick={() => router.push(tab.href)}
              style={{ padding: '12px 18px', fontSize: '13px', cursor: 'pointer',
                borderBottom: isActive ? `2px solid ${T.teal}` : '2px solid transparent',
                color: isActive ? T.teal : T.txSecondary,
                fontWeight: isActive ? 500 : 400,
                background: 'transparent', border: 'none',
                borderBottom: isActive ? `2px solid ${T.teal}` : '2px solid transparent',
                display: 'flex', alignItems: 'center', gap: '7px',
                transition: 'color 0.15s',
              }}>
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* ── Page content ── */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {children}
      </div>
    </div>
  )
}

function GridIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="1" width="6" height="6" rx="1" /><rect x="9" y="1" width="6" height="6" rx="1" />
      <rect x="1" y="9" width="6" height="6" rx="1" /><rect x="9" y="9" width="6" height="6" rx="1" />
    </svg>
  )
}

function ImageIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="1" width="14" height="14" rx="2" />
      <circle cx="5.5" cy="5.5" r="1.5" />
      <path d="M1 11l4-4 3 3 2-2 5 5" />
    </svg>
  )
}

function MsgIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 10a2 2 0 0 1-2 2H5l-3 3V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function ChartIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12l4-5 3 3 3-4 4 2" /><path d="M1 15h14" />
    </svg>
  )
}
