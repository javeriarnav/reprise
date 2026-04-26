import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/onboarding/complete
 * Marks onboarding as done so the user goes straight to dashboard on next login.
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { clinicId } = body

    if (!clinicId) return Response.json({ error: 'clinicId required.' }, { status: 400 })

    const admin = createAdminClient()
    const { error: updateError } = await admin
      .from('clinics')
      .update({ onboarding_complete: true })
      .eq('id', clinicId)

    if (updateError) {
      console.error('Complete onboarding error:', updateError)
      return Response.json({ error: 'Could not mark onboarding complete.' }, { status: 500 })
    }

    return Response.json({ ok: true }, { status: 200 })
  } catch (err) {
    console.error('Onboarding complete error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
