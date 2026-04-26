import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/onboarding/clinic
 * Creates the clinic record + owner user record.
 * Uses admin client (bypasses RLS) since the users table doesn't exist yet for this user.
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { name, address, phone, logoUrl, multiBranch, ownerName, ownerEmail, userId } = body

    if (!name?.trim()) {
      return Response.json({ error: 'Clinic name is required.' }, { status: 400 })
    }

    const admin = createAdminClient()

    // Check if user already has a clinic (idempotent — re-run safe)
    const { data: existingUser } = await admin
      .from('users')
      .select('clinic_id')
      .eq('id', user.id)
      .single()

    let clinicId = existingUser?.clinic_id

    if (!clinicId) {
      // Create clinic
      const { data: clinic, error: clinicError } = await admin
        .from('clinics')
        .insert({
          name: name.trim(),
          address: address?.trim() || null,
          phone: phone?.trim() || null,
          logo_url: logoUrl || null,
          plan: 'free',
          onboarding_complete: false,
          multi_branch: multiBranch || false,
        })
        .select('id')
        .single()

      if (clinicError) {
        console.error('Clinic insert error:', clinicError)
        return Response.json({ error: 'Could not create clinic. ' + clinicError.message }, { status: 500 })
      }

      clinicId = clinic.id

      // Create owner user record
      const { error: userError } = await admin
        .from('users')
        .insert({
          id: user.id,
          clinic_id: clinicId,
          branch_id: null,
          role: 'owner',
          name: ownerName?.trim() || ownerEmail,
          email: ownerEmail || user.email,
          is_active: true,
        })

      if (userError) {
        console.error('User insert error:', userError)
        // Rollback clinic if user insert failed
        await admin.from('clinics').delete().eq('id', clinicId)
        return Response.json({ error: 'Could not create user record. ' + userError.message }, { status: 500 })
      }
    } else {
      // Update existing clinic if re-running
      await admin.from('clinics').update({
        name: name.trim(),
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        logo_url: logoUrl || null,
        multi_branch: multiBranch || false,
      }).eq('id', clinicId)

      await admin.from('users').update({
        name: ownerName?.trim() || ownerEmail,
      }).eq('id', user.id)
    }

    return Response.json({ clinicId }, { status: 200 })
  } catch (err) {
    console.error('Onboarding clinic error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
