import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/feedback
 * Returns all feedback form submissions for the current user's clinic.
 */
export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id, branch_id, role').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    let branchIds
    if (userRec.role === 'receptionist' && userRec.branch_id) {
      branchIds = [userRec.branch_id]
    } else {
      const { data: branches } = await admin.from('branches').select('id').eq('clinic_id', userRec.clinic_id)
      branchIds = (branches || []).map(b => b.id)
    }

    if (!branchIds.length) return Response.json({ feedback: [] })

    const { data: feedback, error } = await admin
      .from('feedback_responses')
      .select(`
        id, form_url_token, form_opened_at, form_submitted_at,
        q1_what_went_wrong, q2_how_we_can_improve, q3_overall_sentiment,
        additional_comments, created_at,
        patients (id, name, phone, sentiment_score)
      `)
      .in('branch_id', branchIds)
      .order('created_at', { ascending: false })

    if (error) return Response.json({ error: 'DB error.' }, { status: 500 })

    return Response.json({ feedback: feedback || [] })
  } catch (err) {
    console.error('Feedback GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
