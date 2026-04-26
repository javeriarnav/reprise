import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/onboarding/branch — Create the first branch
 * PATCH /api/onboarding/branch — Update WATI config or templates on an existing branch
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { clinicId, name, address, whatsappNumber, googleReviewUrl } = body

    if (!clinicId) return Response.json({ error: 'clinicId required.' }, { status: 400 })
    if (!name?.trim()) return Response.json({ error: 'Branch name is required.' }, { status: 400 })
    if (!whatsappNumber?.trim()) return Response.json({ error: 'WhatsApp number is required.' }, { status: 400 })

    const admin = createAdminClient()

    // Check if a branch already exists for this clinic (idempotent)
    const { data: existing } = await admin
      .from('branches')
      .select('id')
      .eq('clinic_id', clinicId)
      .limit(1)
      .single()

    let branchId = existing?.id

    if (!branchId) {
      const { data: branch, error: branchError } = await admin
        .from('branches')
        .insert({
          clinic_id: clinicId,
          name: name.trim(),
          address: address?.trim() || null,
          whatsapp_number: whatsappNumber.trim(),
          whatsapp_status: 'disconnected',
          google_review_url: googleReviewUrl?.trim() || null,
          is_active: true,
        })
        .select('id')
        .single()

      if (branchError) {
        console.error('Branch insert error:', branchError)
        return Response.json({ error: 'Could not create branch. ' + branchError.message }, { status: 500 })
      }

      branchId = branch.id

      // Link user to this branch
      await admin.from('users').update({ branch_id: branchId }).eq('id', user.id)
    } else {
      // Update existing branch
      await admin.from('branches').update({
        name: name.trim(),
        address: address?.trim() || null,
        whatsapp_number: whatsappNumber.trim(),
        google_review_url: googleReviewUrl?.trim() || null,
      }).eq('id', branchId)
    }

    return Response.json({ branchId }, { status: 200 })
  } catch (err) {
    console.error('Onboarding branch POST error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { branchId, watiApiEndpoint, watiAccessToken, whatsappStatus, messageTemplates } = body

    if (!branchId) return Response.json({ error: 'branchId required.' }, { status: 400 })

    const admin = createAdminClient()
    const updates = {}

    if (watiApiEndpoint !== undefined) updates.wati_api_endpoint = watiApiEndpoint
    if (watiAccessToken !== undefined) updates.wati_access_token = watiAccessToken
    if (whatsappStatus !== undefined) updates.whatsapp_status = whatsappStatus
    if (messageTemplates !== undefined) updates.message_templates = messageTemplates

    const { error: updateError } = await admin
      .from('branches')
      .update(updates)
      .eq('id', branchId)

    if (updateError) {
      console.error('Branch PATCH error:', updateError)
      return Response.json({ error: 'Could not update branch. ' + updateError.message }, { status: 500 })
    }

    return Response.json({ ok: true }, { status: 200 })
  } catch (err) {
    console.error('Onboarding branch PATCH error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
