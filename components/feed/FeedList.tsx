'use client'

import React, { useState } from 'react'
import { PostCard } from './PostCard'
import { PostWithAuthor } from '@/lib/types'
import { MessageSquareDashed, Sparkles, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface FeedListProps {
  initialPosts: PostWithAuthor[]
  currentUserId: string
}

export function FeedList({ initialPosts, currentUserId }: FeedListProps) {
  const router = useRouter()
  const [posts, setPosts] = useState<PostWithAuthor[]>(initialPosts)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Keep state in sync if initialPosts changes from server revalidation
  React.useEffect(() => {
    setPosts(initialPosts)
  }, [initialPosts])

  const handleDeleteSuccess = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId))
  }

  const handleManualRefresh = () => {
    setIsRefreshing(true)
    router.refresh()
    setTimeout(() => setIsRefreshing(false), 600)
  }

  if (posts.length === 0) {
    return (
      <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-10 text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10">
          <MessageSquareDashed className="w-8 h-8" />
        </div>
        <div className="max-w-sm mx-auto">
          <h3 className="text-lg font-semibold text-white">No campus posts yet</h3>
          <p className="text-neutral-400 text-sm mt-1">
            Be the first to share an update, start a discussion, or ask a question to the VIT community!
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header filter/refresh strip */}
      <div className="flex items-center justify-between px-1 text-xs text-neutral-400 font-medium">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Latest Discussions</span>
        </div>
        <button
          onClick={handleManualRefresh}
          className="flex items-center gap-1.5 hover:text-white transition-colors p-1 rounded-lg"
          title="Refresh feed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-400' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Post cards list */}
      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={currentUserId}
            onDeleteSuccess={handleDeleteSuccess}
          />
        ))}
      </div>
    </div>
  )
}
