import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/screenshots?status=needs_review
 * Returns screenshots for the current user's clinic.
 */
export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id, branch_id, role').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    const url = new URL(request.url)
    const status = url.searchParams.get('status') || ''

    let branchIds
    if (userRec.role === 'receptionist' && userRec.branch_id) {
      branchIds = [userRec.branch_id]
    } else {
      const { data: branches } = await admin.from('branches').select('id').eq('clinic_id', userRec.clinic_id)
      branchIds = (branches || []).map(b => b.id)
    }

    if (!branchIds.length) return Response.json({ screenshots: [] })

    // Get patient IDs in this clinic's branches
    const { data: patientRows } = await admin
      .from('patients')
      .select('id')
      .in('branch_id', branchIds)

    const patientIds = (patientRows || []).map(p => p.id)
    if (!patientIds.length) return Response.json({ screenshots: [] })

    let q = admin
      .from('screenshots')
      .select(`
        id, storage_path, status, ai_check_status, ai_check_confidence,
        ai_check_reason, reviewed_at, note, created_at,
        patients (id, name, phone, sentiment_score, branch_id)
      `)
      .in('patient_id', patientIds)
      .order('created_at', { ascending: false })

    if (status) q = q.eq('status', status)

    const { data: screenshots, error } = await q
    if (error) return Response.json({ error: 'DB error' }, { status: 500 })

    const appUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
    const withUrls = (screenshots || []).map(sc => ({
      ...sc,
      public_url: sc.storage_path
        ? `${appUrl}/storage/v1/object/public/review-screenshots/${sc.storage_path}`
        : null,
    }))

    return Response.json({ screenshots: withUrls })
  } catch (err) {
    console.error('Screenshots GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
