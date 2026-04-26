import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/insights/digests
 * Returns weekly digest reports for the current user's clinic.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    const { data: digests, error } = await admin
      .from('weekly_digest_reports')
      .select('id, week_start, week_end, total_feedback_responses, top_themes, summary_text, sent_at, created_at')
      .eq('clinic_id', userRec.clinic_id)
      .order('week_start', { ascending: false })
      .limit(12)

    if (error) return Response.json({ error: 'DB error.' }, { status: 500 })

    return Response.json({ digests: digests || [] })
  } catch (err) {
    console.error('Insights digests GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
