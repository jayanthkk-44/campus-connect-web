import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ProfileClient } from '@/components/profile/ProfileClient'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // 1. Fetch profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // 2. Fetch recent posts
  const { data: posts } = await supabase
    .from('posts')
    .select('id, content, created_at, likes_count')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // 3. Fetch marketplace listings
  const { data: listings } = await supabase
    .from('marketplace_listings')
    .select('id, title, price, status, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // 4. Fetch events organized
  const { data: events } = await supabase
    .from('events')
    .select('id, title, start_time, location')
    .eq('organizer_id', user.id)
    .order('start_time', { ascending: false })
    .limit(5)

  // 5. Fetch uploaded notes
  const { data: notes } = await supabase
    .from('academic_notes')
    .select('id, title, subject, download_count, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div style={{ background: '#ebeae6', minHeight: '100vh', paddingTop: '32px', paddingBottom: '32px' }}>
      <div style={{ maxWidth: '768px', margin: '0 auto', padding: '0 16px' }}>
        <ProfileClient 
          profile={profile} 
          currentUserId={user.id} 
          posts={posts || []}
          listings={listings || []}
          events={events || []}
          notes={notes || []}
        />
      </div>
    </div>
  )
}
