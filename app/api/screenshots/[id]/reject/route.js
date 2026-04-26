import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/screenshots/[id]/reject
 * Manually rejects a screenshot. Body: { note?: string }
 */
export async function POST(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id, id').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    const { id } = await params
    const body = await request.json().catch(() => ({}))
    const note = body.note?.trim() || null

    const { data: screenshot } = await admin
      .from('screenshots')
      .select('id, patient_id')
      .eq('id', id)
      .single()

    if (!screenshot) return Response.json({ error: 'Screenshot not found.' }, { status: 404 })

    const { data: patient } = await admin
      .from('patients')
      .select('branch_id')
      .eq('id', screenshot.patient_id)
      .single()

    const { data: branch } = await admin
      .from('branches')
      .select('clinic_id')
      .eq('id', patient.branch_id)
      .single()

    if (!branch || branch.clinic_id !== userRec.clinic_id) {
      return Response.json({ error: 'Access denied.' }, { status: 403 })
    }

    const now = new Date().toISOString()

    await admin.from('screenshots').update({
      status:      'rejected',
      reviewed_by: userRec.id,
      reviewed_at: now,
      note,
    }).eq('id', id)

    await admin.from('patients').update({
      review_status: 'screenshot_rejected',
      reject_note:   note,
    }).eq('id', screenshot.patient_id)

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Screenshot reject error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
