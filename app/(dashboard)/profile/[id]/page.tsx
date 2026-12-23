import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ProfileClient } from '@/components/profile/ProfileClient'

export const dynamic = 'force-dynamic'

interface PublicProfilePageProps {
  params: Promise<{
    id: string
  }>
}

export default async function PublicProfilePage({ params }: PublicProfilePageProps) {
  const resolvedParams = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // If trying to view own profile through ID, redirect to main profile route
  if (user.id === resolvedParams.id) {
    redirect('/profile')
  }

  // 1. Fetch profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', resolvedParams.id)
    .single()

  if (!profile) {
    return (
      <div style={{ background: '#ebeae6', minHeight: '100vh', padding: '64px 16px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#37352f', marginBottom: '8px' }}>Student Not Found</h2>
        <p style={{ color: '#787774', marginBottom: '24px' }}>The profile you are looking for does not exist or has been removed.</p>
        <Link href="/collaborator" style={{ color: '#2383e2', fontWeight: 500, textDecoration: 'none' }}>
          ← Back to Directory
        </Link>
      </div>
    )
  }

  // 2. Fetch recent posts
  const { data: posts } = await supabase
    .from('posts')
    .select('id, content, created_at, likes_count')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // 3. Fetch marketplace listings
  const { data: listings } = await supabase
    .from('marketplace_listings')
    .select('id, title, price, status, created_at')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // 4. Fetch events organized
  const { data: events } = await supabase
    .from('events')
    .select('id, title, start_time, location')
    .eq('organizer_id', profile.id)
    .order('start_time', { ascending: false })
    .limit(5)

  // 5. Fetch uploaded notes
  const { data: notes } = await supabase
    .from('academic_notes')
    .select('id, title, subject, download_count, created_at')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div style={{ background: '#ebeae6', minHeight: '100vh', paddingTop: '32px', paddingBottom: '32px' }}>
      <div style={{ maxWidth: '768px', margin: '0 auto', padding: '0 16px' }}>
        <div style={{ marginBottom: '16px' }}>
          <Link href="/collaborator" style={{ fontSize: '14px', color: '#787774', textDecoration: 'none' }}>
            ← Back to directory
          </Link>
        </div>
        <ProfileClient 
          profile={profile} 
          currentUserId={user.id} 
          posts={posts || []}
          listings={listings || []}
          events={events || []}
          notes={notes || []}
          isPublicView={true}
        />
      </div>
    </div>
  )
}
