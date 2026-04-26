import { createAdminClient } from '@/lib/supabase-admin'
import { createClient } from '@/lib/supabase-server'

/**
 * GET /api/analytics/overview
 * Returns stat card data for the dashboard.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return Response.json({ error: 'Not authenticated.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: userRec } = await admin.from('users').select('clinic_id, branch_id, role').eq('id', user.id).single()
    if (!userRec?.clinic_id) return Response.json({ error: 'User not set up.' }, { status: 400 })

    // Get branch IDs
    let branchIds
    if (userRec.role === 'receptionist' && userRec.branch_id) {
      branchIds = [userRec.branch_id]
    } else {
      const { data: branches } = await admin.from('branches').select('id').eq('clinic_id', userRec.clinic_id)
      branchIds = (branches || []).map(b => b.id)
    }

    if (!branchIds.length) {
      return Response.json({ addedToday: 0, preScreened: 0, autoVerified: 0, avgRating: null, totalPatients: 0, totalVerified: 0, conversionRate: 0 })
    }

    // Today's date range (IST-aware — use UTC start of today)
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const [allRes, todayRes, screenedRes, verifiedRes] = await Promise.all([
      // Total patients
      admin.from('patients').select('id', { count: 'exact', head: true }).in('branch_id', branchIds),
      // Added today
      admin.from('patients').select('id', { count: 'exact', head: true })
        .in('branch_id', branchIds).gte('created_at', todayStart.toISOString()),
      // Pre-screened (have replied to WA)
      admin.from('patients').select('sentiment_score', { count: 'exact' })
        .in('branch_id', branchIds).not('sentiment_score', 'is', null),
      // Auto-verified
      admin.from('patients').select('id', { count: 'exact', head: true })
        .in('branch_id', branchIds).eq('review_status', 'auto_verified'),
    ])

    // Calculate avg rating
    const scores = (screenedRes.data || []).map(p => p.sentiment_score).filter(Boolean)
    const avgRating = scores.length
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : null

    const totalPatients = allRes.count || 0
    const totalVerified = verifiedRes.count || 0
    const conversionRate = totalPatients > 0
      ? Math.round((totalVerified / totalPatients) * 100)
      : 0

    return Response.json({
      addedToday:     todayRes.count || 0,
      preScreened:    screenedRes.count || 0,
      autoVerified:   totalVerified,
      avgRating,
      totalPatients,
      totalVerified,
      conversionRate,
    })
  } catch (err) {
    console.error('Analytics overview error:', err)
    return Response.json({ error: 'Server error.' }, { status: 500 })
  }
}
