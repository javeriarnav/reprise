import { createAdminClient } from '@/lib/supabase-admin'
import { sendTemplate, sendText, downloadMedia } from '@/lib/wati'
import { checkScreenshot } from '@/lib/openai'

/**
 * POST /api/whatsapp/webhook
 * WATI sends every inbound WhatsApp event here.
 * Set this URL in WATI Dashboard → Settings → Webhook.
 *
 * Handles:
 *   - Text reply with star rating (1–5) → pre-screen response
 *   - Image message → screenshot upload + AI check
 */
export async function POST(request) {
  try {
    const body = await request.json()

    // WATI wraps payload in different shapes depending on event type
    const waNumber  = body.waId || body.whatsappNumber || ''
    const msgType   = body.type || ''           // 'text' | 'image' | etc.
    const msgText   = body.text?.body?.trim() || body.text?.trim() || ''
    const mediaId   = body.image?.id || body.video?.id || ''

    if (!waNumber) return Response.json({ ok: true }) // ignore malformed

    const admin = createAdminClient()

    // Normalise phone to E.164 (+91...)
    const phone = waNumber.startsWith('+') ? waNumber : `+${waNumber}`

    // Find the patient by phone (most recent, in case of duplicates)
    const { data: patient } = await admin
      .from('patients')
      .select('id, name, branch_id, whatsapp_status, sentiment_score, review_status, routed_to')
      .eq('phone', phone)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!patient) return Response.json({ ok: true }) // unknown contact

    // Fetch branch config for WATI creds + Google review URL
    const { data: branch } = await admin
      .from('branches')
      .select('id, wati_api_endpoint, wati_access_token, google_review_url, message_templates')
      .eq('id', patient.branch_id)
      .single()

    if (!branch) return Response.json({ ok: true })

    const branchConfig = {
      wati_api_endpoint: branch.wati_api_endpoint,
      wati_access_token: branch.wati_access_token,
    }

    // Log inbound message
    await admin.from('whatsapp_messages').insert({
      patient_id:   patient.id,
      branch_id:    patient.branch_id,
      direction:    'inbound',
      message_type: mediaId ? 'image' : 'text',
      body:         msgText || null,
    })

    // ── IMAGE MESSAGE: screenshot upload ──────────────────────────────────────
    if (mediaId) {
      await handleScreenshot({ admin, patient, branch, branchConfig, mediaId })
      return Response.json({ ok: true })
    }

    // ── TEXT MESSAGE: parse star rating ───────────────────────────────────────
    if (msgType === 'text' && msgText) {
      await handleTextReply({ admin, patient, branch, branchConfig, msgText })
      return Response.json({ ok: true })
    }

    return Response.json({ ok: true })
  } catch (err) {
    console.error('Webhook error:', err)
    return Response.json({ ok: true }) // always 200 to WATI
  }
}

// ─── Handle inbound text (rating reply) ─────────────────────────────────────

async function handleTextReply({ admin, patient, branch, branchConfig, msgText }) {
  const rating = parseRating(msgText)
  if (rating === null) return // not a rating — ignore

  // Already pre-screened? Don't re-process
  if (patient.sentiment_score !== null) return

  await admin.from('patients').update({
    sentiment_score: rating,
    whatsapp_status: 'replied',
  }).eq('id', patient.id)

  if (rating >= 4) {
    // High rating → route to Google Review
    await routeHighRating({ admin, patient, branch, branchConfig, rating })
  } else {
    // Low rating (1–3) → route to feedback form
    await routeLowRating({ admin, patient, branch, branchConfig, rating })
  }
}

function parseRating(text) {
  // Accept: "4", "4/5", "4 stars", "⭐⭐⭐⭐", emoji stars
  const stars = (text.match(/⭐/g) || []).length
  if (stars >= 1 && stars <= 5) return stars

  const numMatch = text.match(/^(\d)/)
  if (numMatch) {
    const n = parseInt(numMatch[1])
    if (n >= 1 && n <= 5) return n
  }
  return null
}

async function routeHighRating({ admin, patient, branch, branchConfig, rating }) {
  const googleUrl = branch.google_review_url || ''
  const tpl = branch.message_templates?.high_rating || 'high_rating_followup'

  try {
    await sendTemplate(branchConfig, patient.phone, tpl, [
      { name: 'patient_name', value: patient.name },
      { name: 'google_review_url', value: googleUrl },
    ])
    await admin.from('whatsapp_messages').insert({
      patient_id:   patient.id,
      branch_id:    patient.branch_id,
      direction:    'outbound',
      message_type: 'template',
      body:         `[${tpl}] → Google review link sent`,
      status:       'sent',
    })
  } catch (err) {
    console.error('High-rating template send failed:', err.message)
  }

  await admin.from('patients').update({
    review_status: 'review_requested',
    routed_to:     'google',
  }).eq('id', patient.id)
}

async function routeLowRating({ admin, patient, branch, branchConfig, rating }) {
  // Create a feedback form token
  const token = crypto.randomUUID()
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const formUrl = `${appUrl}/feedback/${token}`

  await admin.from('feedback_responses').insert({
    patient_id:    patient.id,
    branch_id:     patient.branch_id,
    form_url_token: token,
  })

  const tpl = branch.message_templates?.low_rating || 'low_rating_feedback'

  try {
    await sendTemplate(branchConfig, patient.phone, tpl, [
      { name: 'patient_name', value: patient.name },
      { name: 'feedback_url', value: formUrl },
    ])
    await admin.from('whatsapp_messages').insert({
      patient_id:   patient.id,
      branch_id:    patient.branch_id,
      direction:    'outbound',
      message_type: 'template',
      body:         `[${tpl}] → Feedback form link sent`,
      status:       'sent',
    })
  } catch (err) {
    console.error('Low-rating template send failed:', err.message)
  }

  await admin.from('patients').update({
    review_status:     'complaint_pending',
    routed_to:         'feedback',
    complaint_flagged: true,
  }).eq('id', patient.id)
}

// ─── Handle inbound image (screenshot) ──────────────────────────────────────

async function handleScreenshot({ admin, patient, branch, branchConfig, mediaId }) {
  let imageBuffer, mimeType = 'image/jpeg'

  try {
    imageBuffer = await downloadMedia(mediaId, branchConfig)
  } catch (err) {
    console.error('Media download failed:', err.message)
    return
  }

  // Upload to Supabase Storage
  const fileName = `${patient.branch_id}/${patient.id}/${Date.now()}.jpg`
  const { error: uploadError } = await createAdminClient()
    .storage
    .from('review-screenshots')
    .upload(fileName, imageBuffer, { contentType: mimeType, upsert: false })

  if (uploadError) {
    console.error('Storage upload failed:', uploadError.message)
    return
  }

  // Insert screenshot record
  const { data: screenshot } = await admin.from('screenshots').insert({
    patient_id:       patient.id,
    uploaded_by_wa:   true,
    storage_path:     fileName,
    status:           'pending',
    ai_check_status:  'pending',
  }).select('id').single()

  if (!screenshot) return

  // Run AI check
  let aiResult = { isReal: false, confidence: 0, reason: 'AI check not run' }
  try {
    aiResult = await checkScreenshot(imageBuffer, mimeType)
  } catch (err) {
    console.error('AI check failed:', err.message)
  }

  const AUTO_VERIFY_THRESHOLD = 0.85

  let newStatus = 'needs_review'
  let reviewStatus = patient.review_status

  if (aiResult.isReal && aiResult.confidence >= AUTO_VERIFY_THRESHOLD) {
    newStatus = 'auto_verified'
    reviewStatus = 'auto_verified'
  } else if (!aiResult.isReal && aiResult.confidence >= AUTO_VERIFY_THRESHOLD) {
    newStatus = 'rejected'
    reviewStatus = 'screenshot_rejected'
  }

  await admin.from('screenshots').update({
    status:               newStatus,
    ai_check_status:      'done',
    ai_check_confidence:  aiResult.confidence,
    ai_check_reason:      aiResult.reason,
  }).eq('id', screenshot.id)

  await admin.from('patients').update({
    review_status:   reviewStatus,
    ai_check_result: aiResult.reason,
  }).eq('id', patient.id)

  // Send thank-you if auto-verified
  if (newStatus === 'auto_verified') {
    await sendThankYou({ admin, patient, branch, branchConfig })
  }
}

async function sendThankYou({ admin, patient, branch, branchConfig }) {
  if (patient.thank_you_sent) return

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
      body:         `[${tpl}] → Thank you sent`,
      status:       'sent',
    })
  } catch (err) {
    console.error('Thank-you template send failed:', err.message)
  }
}
