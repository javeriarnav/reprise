import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * POST /api/onboarding/staff
 * Invites staff via Supabase auth magic link (inviteUserByEmail).
 * Each invited user gets role = 'receptionist'.
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return Response.json({ error: 'Not authenticated.' }, { status: 401 })
    }

    const body = await request.json()
    const { emails, branchId, clinicId } = body

    if (!emails?.length || !clinicId) {
      return Response.json({ error: 'emails and clinicId required.' }, { status: 400 })
    }

    const admin = createAdminClient()
    let invited = 0

    for (const email of emails) {
      const cleanEmail = email.trim().toLowerCase()
      if (!cleanEmail || !cleanEmail.includes('@')) continue

      // Invite via Supabase auth
      const { data: inviteData, error: inviteError } = await admin.auth.admin.inviteUserByEmail(cleanEmail, {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/login`,
        data: {
          role: 'receptionist',
          clinic_id: clinicId,
          branch_id: branchId || null,
        },
      })

      if (inviteError) {
        console.error(`Invite error for ${cleanEmail}:`, inviteError.message)
        continue // Don't fail the whole request for one bad email
      }

      // Pre-create user record so they land on the right dashboard
      if (inviteData?.user) {
        await admin.from('users').upsert({
          id: inviteData.user.id,
          clinic_id: clinicId,
          branch_id: branchId || null,
          role: 'receptionist',
          name: cleanEmail.split('@')[0],
          email: cleanEmail,
          is_active: true,
        }, { onConflict: 'id' })
      }

      invited++
    }

    return Response.json({ invited }, { status: 200 })
  } catch (err) {
    console.error('Staff invite error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
