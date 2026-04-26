import { createAdminClient } from '@/lib/supabase-admin'

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

/**
 * GET /api/cron/weekly-digest
 * Vercel Cron — runs Sunday at 22:00 IST (16:30 UTC).
 * Collects last 7 days of 1–2 star feedback, generates an AI summary,
 * and stores it in weekly_digest_reports.
 */
export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const auth = request.headers.get('authorization')
    if (auth !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const admin = createAdminClient()

  const weekEnd   = new Date()
  const weekStart = new Date(weekEnd)
  weekStart.setDate(weekEnd.getDate() - 7)

  // Get all clinics with at least one branch
  const { data: clinics } = await admin.from('clinics').select('id')
  if (!clinics?.length) return Response.json({ digests: 0 })

  let digestsCreated = 0

  for (const clinic of clinics) {
    try {
      await generateDigest({ admin, clinic, weekStart, weekEnd })
      digestsCreated++
    } catch (err) {
      console.error(`Digest failed for clinic ${clinic.id}:`, err.message)
    }
  }

  return Response.json({ digests: digestsCreated })
}

async function generateDigest({ admin, clinic, weekStart, weekEnd }) {
  // Get all branches for this clinic
  const { data: branches } = await admin
    .from('branches')
    .select('id')
    .eq('clinic_id', clinic.id)
    .eq('is_active', true)

  if (!branches?.length) return

  const branchIds = branches.map(b => b.id)

  // Get submitted feedback responses for this period
  const { data: responses } = await admin
    .from('feedback_responses')
    .select(`
      q1_what_went_wrong,
      q2_how_we_can_improve,
      q3_overall_sentiment,
      additional_comments,
      form_submitted_at,
      patients (sentiment_score, name)
    `)
    .in('branch_id', branchIds)
    .not('form_submitted_at', 'is', null)
    .gte('form_submitted_at', weekStart.toISOString())
    .lte('form_submitted_at', weekEnd.toISOString())

  if (!responses?.length) {
    // Still record a digest with zero responses
    await admin.from('weekly_digest_reports').insert({
      clinic_id:                clinic.id,
      week_start:               weekStart.toISOString().split('T')[0],
      week_end:                 weekEnd.toISOString().split('T')[0],
      total_feedback_responses: 0,
      summary_text:             'No complaints received this week.',
      top_themes:               [],
      raw_responses_snapshot:   [],
    })
    return
  }

  // Build snapshot for storage
  const snapshot = responses.map(r => ({
    rating:       r.patients?.sentiment_score,
    what:         r.q1_what_went_wrong,
    how:          r.q2_how_we_can_improve,
    sentiment:    r.q3_overall_sentiment,
    comments:     r.additional_comments,
  }))

  // Generate AI summary
  const { summary, themes } = await summariseFeedback(snapshot)

  await admin.from('weekly_digest_reports').insert({
    clinic_id:                clinic.id,
    week_start:               weekStart.toISOString().split('T')[0],
    week_end:                 weekEnd.toISOString().split('T')[0],
    total_feedback_responses: responses.length,
    summary_text:             summary,
    top_themes:               themes,
    raw_responses_snapshot:   snapshot,
    sent_at:                  new Date().toISOString(),
  })
}

async function summariseFeedback(responses) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return { summary: 'AI summary unavailable (no API key).', themes: [] }

  const text = responses
    .map((r, i) => `Complaint ${i + 1} (${r.rating}★):\n- What went wrong: ${r.what || 'N/A'}\n- How to improve: ${r.how || 'N/A'}\n- Sentiment: ${r.sentiment || 'N/A'}\n- Comments: ${r.comments || 'N/A'}`)
    .join('\n\n')

  const prompt = `You are a clinic operations analyst. Analyse these patient complaints and produce a brief weekly digest.

${text}

Respond ONLY with valid JSON:
{
  "summary": "2-3 paragraph narrative summary of the main issues and recommended actions",
  "themes": ["theme1", "theme2", "theme3"]
}
themes should be 3-5 short phrases (e.g. "Long waiting times", "Staff communication", "Billing confusion").`

  try {
    const res = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(45000),
    })

    const data = await res.json()
    const raw = data.choices?.[0]?.message?.content?.trim() || ''
    return JSON.parse(raw)
  } catch {
    return { summary: `${responses.length} complaints received this week.`, themes: [] }
  }
}
