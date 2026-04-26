import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/patients/[id]
 * Returns a single patient with their WhatsApp message history and screenshots.
 */
export async function GET(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id, branch_id, role').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    const { id } = await params

    // Fetch patient — verify it belongs to the user's clinic
    const { data: patient, error: ptError } = await admin
      .from('patients')
      .select(`
        id, name, phone, created_at, whatsapp_status, sentiment_score,
        review_status, routed_to, send_scheduled_at, sent_at, submitted_at,
        verified_at, thank_you_sent, coupon_code, reject_note,
        branch_id
      `)
      .eq('id', id)
      .single()

    if (ptError || !patient) return Response.json({ error: 'Patient not found.' }, { status: 404 })

    // Verify clinic access
    const { data: branch } = await admin.from('branches').select('clinic_id').eq('id', patient.branch_id).single()
    if (!branch || branch.clinic_id !== userRec.clinic_id) {
      return Response.json({ error: 'Access denied.' }, { status: 403 })
    }

    // Fetch messages
    const { data: messages } = await admin
      .from('whatsapp_messages')
      .select('id, direction, message_type, body, status, sent_at')
      .eq('patient_id', id)
      .order('sent_at', { ascending: true })

    // Fetch screenshots
    const { data: screenshots } = await admin
      .from('screenshots')
      .select('id, storage_path, status, ai_check_reason, ai_check_confidence, reviewed_at, note, created_at')
      .eq('patient_id', id)
      .order('created_at', { ascending: true })

    // Add public URL for screenshots
    const screenshotsWithUrls = (screenshots || []).map(sc => ({
      ...sc,
      public_url: sc.storage_path
        ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/review-screenshots/${sc.storage_path}`
        : null,
    }))

    return Response.json({ patient, messages: messages || [], screenshots: screenshotsWithUrls })
  } catch (err) {
    console.error('Patient GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
