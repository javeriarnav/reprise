import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/patients?page=1&limit=20&search=&status=
 * Returns paginated patients for the current user's clinic.
 */
export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()

    // Get user's clinic_id
    const { data: userRec } = await admin.from('users').select('clinic_id, branch_id, role').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    const url = new URL(request.url)
    const page   = parseInt(url.searchParams.get('page')   || '1')
    const limit  = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100)
    const search = url.searchParams.get('search') || ''
    const status = url.searchParams.get('status') || ''
    const offset = (page - 1) * limit

    // Get all branch IDs for this clinic (or just the user's branch if receptionist)
    let branchIds
    if (userRec.role === 'receptionist' && userRec.branch_id) {
      branchIds = [userRec.branch_id]
    } else {
      const { data: branches } = await admin.from('branches').select('id').eq('clinic_id', userRec.clinic_id)
      branchIds = (branches || []).map(b => b.id)
    }

    if (!branchIds.length) return Response.json({ patients: [], total: 0 })

    let q = admin
      .from('patients')
      .select('id, name, phone, created_at, whatsapp_status, sentiment_score, review_status, routed_to', { count: 'exact' })
      .in('branch_id', branchIds)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (search) {
      q = q.or(`name.ilike.%${search}%,phone.ilike.%${search}%`)
    }
    if (status && status !== 'all') {
      if (['pending', 'sent', 'failed'].includes(status)) {
        q = q.eq('whatsapp_status', status)
      } else {
        q = q.eq('review_status', status)
      }
    }

    const { data: patients, count, error } = await q
    if (error) {
      console.error('Patients GET error:', error)
      return Response.json({ error: 'Could not load patients.' }, { status: 500 })
    }

    return Response.json({ patients: patients || [], total: count || 0 })
  } catch (err) {
    console.error('Patients GET error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}

/**
 * POST /api/patients
 * Creates a new patient and schedules the WhatsApp pre-screen (6h from now).
 * Body: { name, phone, branchId? }
 */
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('id, clinic_id, branch_id').eq('id', user.id).single()
    if (!userRec) return Response.json({ error: 'User not found.' }, { status: 400 })

    const body = await request.json()
    const name  = body.name?.trim()
    const phone = body.phone?.trim()
    const branchId = body.branchId || userRec.branch_id

    if (!name)    return Response.json({ error: 'Patient name is required.' }, { status: 400 })
    if (!phone)   return Response.json({ error: 'Phone number is required.' }, { status: 400 })
    if (!branchId) return Response.json({ error: 'Branch not set. Complete onboarding first.' }, { status: 400 })

    // Schedule WhatsApp send 6 hours from now
    const sendAt = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString()

    const { data: patient, error: insertError } = await admin
      .from('patients')
      .insert({
        branch_id:          branchId,
        added_by:           userRec.id,
        name,
        phone,
        whatsapp_status:    'pending',
        review_status:      'pending',
        routed_to:          'pending',
        send_scheduled_at:  sendAt,
        thank_you_sent:     false,
      })
      .select('id')
      .single()

    if (insertError) {
      console.error('Patient insert error:', insertError)
      return Response.json({ error: 'Could not create patient. ' + insertError.message }, { status: 500 })
    }

    return Response.json({ patientId: patient.id, sendScheduledAt: sendAt }, { status: 201 })
  } catch (err) {
    console.error('Patients POST error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
