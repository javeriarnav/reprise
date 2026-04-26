import { createAdminClient } from '@/lib/supabase-admin'
import { sendTemplate } from '@/lib/wati'

/**
 * GET /api/cron/send-scheduled
 * Vercel Cron — runs every 5 minutes.
 * Picks up patients where send_scheduled_at <= now AND whatsapp_status = 'pending',
 * sends the pre-screen WhatsApp template, and marks them as 'sent'.
 */
export async function GET(request) {
  // Verify this is a legitimate Vercel Cron call
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const auth = request.headers.get('authorization')
    if (auth !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const admin = createAdminClient()
  const now = new Date().toISOString()

  // Fetch all due patients
  const { data: patients, error } = await admin
    .from('patients')
    .select(`
      id, name, phone, branch_id,
      branches (
        wati_api_endpoint, wati_access_token, google_review_url, message_templates
      )
    `)
    .eq('whatsapp_status', 'pending')
    .lte('send_scheduled_at', now)
    .limit(50)

  if (error) {
    console.error('Cron fetch error:', error)
    return Response.json({ error: 'DB error' }, { status: 500 })
  }

  if (!patients?.length) {
    return Response.json({ sent: 0 })
  }

  let sent = 0, failed = 0

  await Promise.allSettled(
    patients.map(async (patient) => {
      const branch = patient.branches
      if (!branch?.wati_api_endpoint || !branch?.wati_access_token) {
        await admin.from('patients').update({ whatsapp_status: 'failed' }).eq('id', patient.id)
        failed++
        return
      }

      const branchConfig = {
        wati_api_endpoint: branch.wati_api_endpoint,
        wati_access_token: branch.wati_access_token,
      }

      const tpl = branch.message_templates?.pre_screen || 'pre_screen_rating'

      try {
        await sendTemplate(branchConfig, patient.phone, tpl, [
          { name: 'patient_name', value: patient.name },
        ])

        await admin.from('patients').update({
          whatsapp_status: 'sent',
          sent_at: new Date().toISOString(),
        }).eq('id', patient.id)

        await admin.from('whatsapp_messages').insert({
          patient_id:   patient.id,
          branch_id:    patient.branch_id,
          direction:    'outbound',
          message_type: 'template',
          body:         `[${tpl}] → Pre-screen sent`,
          status:       'sent',
        })

        sent++
      } catch (err) {
        console.error(`Failed to send to ${patient.id}:`, err.message)
        await admin.from('patients').update({ whatsapp_status: 'failed' }).eq('id', patient.id)
        failed++
      }
    })
  )

  return Response.json({ sent, failed })
}
