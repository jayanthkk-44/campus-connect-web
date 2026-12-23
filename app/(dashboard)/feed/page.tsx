import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CreatePostCard } from '@/components/feed/CreatePostCard'
import { FeedList } from '@/components/feed/FeedList'
import { PostWithAuthor, Profile } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const revalidate = 30

export default async function FeedPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // 1. Fetch current user profile
  let userProfile: Profile | null = null
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    userProfile = profile
  } catch (err) {
    console.error('Error fetching user profile:', err)
  }

  // 2. Fetch posts with author profiles joined via Server Supabase client
  let posts: PostWithAuthor[] = []
  try {
    let rawPosts: any[] = []
    const { data: primaryData, error: postsError } = await supabase
      .from('posts')
      .select(`
        id,
        user_id,
        content,
        media_url,
        likes_count,
        comments_count,
        created_at,
        profiles (
          id,
          full_name,
          avatar_url,
          verified
        )
      `)
      .order('created_at', { ascending: false })

    if (postsError) {
      // Fallback if join relationship named differently
      console.warn('Primary query join notice:', postsError.message)
      const { data: fallbackPosts } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })

      if (fallbackPosts && fallbackPosts.length > 0) {
        const userIds = Array.from(new Set(fallbackPosts.map((p) => p.user_id)))
        const { data: profilesList } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url, verified')
          .in('id', userIds)

        const profileMap = new Map((profilesList || []).map((p) => [p.id, p]))

        rawPosts = fallbackPosts.map((p) => ({
          ...p,
          profiles: profileMap.get(p.user_id) || null,
        }))
      } else {
        rawPosts = []
      }
    } else {
      rawPosts = primaryData || []
    }

    // 3. Fetch user's post_likes to set is_liked
    const { data: likesData } = await supabase
      .from('post_likes')
      .select('post_id')
      .eq('user_id', user.id)

    const likedPostIds = new Set((likesData || []).map((l: any) => l.post_id))

    posts = (rawPosts || []).map((p: any) => ({
      ...p,
      profiles: Array.isArray(p.profiles) ? p.profiles[0] || null : p.profiles || null,
      is_liked: likedPostIds.has(p.id),
    }))
  } catch (err) {
    console.error('Error loading posts:', err)
  }

  return (
    <div style={{ width: '100%', flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div 
        style={{ 
          flex: 1,
          width: '100%',
          maxWidth: '896px', 
          margin: '0 auto', 
          background: '#ffffff', 
          borderLeft: '1px solid #d8d8d5', 
          borderRight: '1px solid #d8d8d5', 
          minHeight: '100vh' 
        }}
      >
        {/* Feed Content: Header, Compose Box, and Posts */}
        <FeedList initialPosts={posts} currentUserId={user.id} currentUserProfile={userProfile} user={user} />
      </div>
    </div>
  )
}
