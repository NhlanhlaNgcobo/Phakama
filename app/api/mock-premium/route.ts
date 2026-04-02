import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Please log in first' }, { status: 401 })
    }

    // Upgrade this user to Pro plan with high limit
    const { error } = await supabase
      .from('users')
      .update({
        plan: 'pro',
        generations_limit: 9999
      })
      .eq('id', user.id)

    if (error) throw error

    return NextResponse.redirect(`${req.nextUrl.origin}/dashboard?mocked=true`)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
