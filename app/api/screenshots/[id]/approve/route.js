import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'
import { sendTemplate } from '@/lib/wati'

/**
 * POST /api/screenshots/[id]/approve
 * Manually approves a screenshot and marks patient as verified.
 * Sends a thank-you WhatsApp if not already sent.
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

    // Fetch screenshot + patient
    const { data: screenshot } = await admin
      .from('screenshots')
      .select('id, patient_id, storage_path, status')
      .eq('id', id)
      .single()

    if (!screenshot) return Response.json({ error: 'Screenshot not found.' }, { status: 404 })

    // Verify access
    const { data: patient } = await admin
      .from('patients')
      .select('id, name, phone, branch_id, thank_you_sent')
      .eq('id', screenshot.patient_id)
      .single()

    const { data: branch } = await admin
      .from('branches')
      .select('clinic_id, wati_api_endpoint, wati_access_token, message_templates')
      .eq('id', patient.branch_id)
      .single()

    if (!branch || branch.clinic_id !== userRec.clinic_id) {
      return Response.json({ error: 'Access denied.' }, { status: 403 })
    }

    const now = new Date().toISOString()

    await admin.from('screenshots').update({
      status:      'approved',
      reviewed_by: userRec.id,
      reviewed_at: now,
    }).eq('id', id)

    await admin.from('patients').update({
      review_status: 'auto_verified',
      verified_at:   now,
      verified_by:   userRec.id,
    }).eq('id', patient.id)

    // Send thank-you if not already sent
    if (!patient.thank_you_sent && branch.wati_api_endpoint && branch.wati_access_token) {
      const branchConfig = {
        wati_api_endpoint: branch.wati_api_endpoint,
        wati_access_token: branch.wati_access_token,
      }
      const tpl = branch.message_templates?.thank_you || 'thank_you_verified'
      try {
        await sendTemplate(branchConfig, patient.phone, tpl, [
          { name: 'patient_name', value: patient.name },
        ])
        await admin.from('patients').update({ thank_you_sent: true }).eq('id', patient.id)
        await admin.from('whatsapp_messages').insert({
          patient_id:   patient.id,
          branch_id:    patient.branch_id,
          direction:    'outbound',
          message_type: 'template',
          body:         `[${tpl}] → Thank you sent (manual approve)`,
          status:       'sent',
        })
      } catch (err) {
        console.error('Thank-you send failed after manual approve:', err.message)
      }
    }

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Screenshot approve error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
