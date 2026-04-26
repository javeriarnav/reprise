import { createAdminClient } from '@/lib/supabase-admin'

/**
 * GET /api/feedback/[token]
 * Returns the feedback form record so the page can pre-check it exists.
 * No auth — patient accesses via token.
 */
export async function GET(request, { params }) {
  try {
    const { token } = await params
    const admin = createAdminClient()

    const { data: form, error } = await admin
      .from('feedback_responses')
      .select('id, form_submitted_at, patients (name)')
      .eq('form_url_token', token)
      .single()

    if (error || !form) return Response.json({ error: 'Form not found.' }, { status: 404 })

    // Mark as opened if first visit
    if (!form.form_opened_at) {
      await admin.from('feedback_responses').update({
        form_opened_at: new Date().toISOString(),
      }).eq('form_url_token', token)
    }

    return Response.json({
      patientName:   form.patients?.name || 'Patient',
      alreadySubmitted: !!form.form_submitted_at,
    })
  } catch (err) {
    console.error('Feedback token GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}

/**
 * POST /api/feedback/[token]
 * Submits the feedback form. No auth — patient submits via token link.
 * Body: { q1, q2, q3, comments }
 */
export async function POST(request, { params }) {
  try {
    const { token } = await params
    const admin = createAdminClient()

    const { data: form, error } = await admin
      .from('feedback_responses')
      .select('id, form_submitted_at')
      .eq('form_url_token', token)
      .single()

    if (error || !form) return Response.json({ error: 'Form not found.' }, { status: 404 })
    if (form.form_submitted_at) return Response.json({ error: 'Already submitted.' }, { status: 409 })

    const body = await request.json()

    await admin.from('feedback_responses').update({
      form_submitted_at:  new Date().toISOString(),
      q1_what_went_wrong: body.q1?.trim() || null,
      q2_how_we_can_improve: body.q2?.trim() || null,
      q3_overall_sentiment:  body.q3?.trim() || null,
      additional_comments:   body.comments?.trim() || null,
    }).eq('form_url_token', token)

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Feedback token POST error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
