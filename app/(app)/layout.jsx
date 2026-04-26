'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

/**
 * Layout for all authenticated app routes: /dashboard, /onboarding, /settings, etc.
 * Checks session on mount. Redirects to /login if not authenticated.
 */
export default function AppLayout({ children }) {
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/login')
      } else {
        setChecking(false)
      }
    })
  }, [router])

  if (checking) {
    return (
      <div style={{
        background: '#0F1117', minHeight: '100vh',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'system-ui', fontSize: '13px', color: '#7B82A0',
      }}>
        Loading...
      </div>
    )
  }

  return <>{children}</>
}
