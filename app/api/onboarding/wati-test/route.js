import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/onboarding/wati-test
 * Tests a WATI API connection by calling the WATI contacts endpoint.
 * Returns { ok: true } or { ok: false, error: string }
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ ok: false, error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { apiEndpoint, accessToken } = body

    if (!apiEndpoint?.trim() || !accessToken?.trim()) {
      return Response.json({ ok: false, error: 'API endpoint and access token are required.' }, { status: 400 })
    }

    // Normalise endpoint — strip trailing slash
    const base = apiEndpoint.trim().replace(/\/$/, '')

    // WATI test: list contacts with pageSize=1 (minimal data fetch)
    const testUrl = `${base}/api/v1/getContacts?pageSize=1&pageNumber=1`

    const watiRes = await fetch(testUrl, {
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    })

    if (watiRes.ok) {
      return Response.json({ ok: true })
    }

    const statusText = await watiRes.text().catch(() => '')
    return Response.json({
      ok: false,
      error: `WATI returned ${watiRes.status}. Check your API endpoint and token.${statusText ? ' Detail: ' + statusText.slice(0, 120) : ''}`,
    })
  } catch (err) {
    const msg = err?.message || 'Unknown error'
    const isTimeout = msg.includes('timeout') || msg.includes('abort')
    return Response.json({
      ok: false,
      error: isTimeout
        ? 'Connection timed out. Check that the WATI API endpoint URL is correct.'
        : 'Could not reach WATI. Check the endpoint URL and try again.',
    }, { status: 200 })
  }
}
