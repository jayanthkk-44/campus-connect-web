import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CreatePostCard } from '@/components/feed/CreatePostCard'
import { FeedList } from '@/components/feed/FeedList'
import { CampusTrendingSidebar } from '@/components/feed/CampusTrendingSidebar'
import { PostWithAuthor, Profile } from '@/lib/types'
import { Sparkles, MessageSquare } from 'lucide-react'

export const dynamic = 'force-dynamic'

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
        image_url,
        likes_count,
        created_at,
        updated_at,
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Top Banner / Feed Title */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <span>Campus Feed</span>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
              Live
            </span>
          </h1>
          <p className="text-neutral-400 text-sm mt-0.5">
            Discover thoughts, announcements, and moments from students across campus.
          </p>
        </div>
      </div>

      {/* Main Grid: Feed + Trending Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Main Feed Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Create Post Widget */}
          <CreatePostCard user={user} profile={userProfile} />

          {/* Posts List */}
          <FeedList initialPosts={posts} currentUserId={user.id} />
        </div>

        {/* Right Sidebar Widget */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="sticky top-6">
            <CampusTrendingSidebar />
          </div>
        </div>
      </div>
    </div>
  )
}
