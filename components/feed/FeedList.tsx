'use client'

import React, { useState } from 'react'
import { PostCard } from './PostCard'
import { PostWithAuthor } from '@/lib/types'
import { MessageSquareDashed, RefreshCw, Search, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { CreatePostCard } from './CreatePostCard'

interface FeedListProps {
  initialPosts: PostWithAuthor[]
  currentUserId: string
  currentUserProfile?: any
  user?: any
}

export function FeedList({ initialPosts, currentUserId, currentUserProfile, user }: FeedListProps) {
  const router = useRouter()
  const [posts, setPosts] = useState<PostWithAuthor[]>(initialPosts)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  React.useEffect(() => {
    setPosts(initialPosts)
  }, [initialPosts])

  const handleDeleteSuccess = (postId: string) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  const handleManualRefresh = () => {
    setIsRefreshing(true)
    router.refresh()
    setTimeout(() => setIsRefreshing(false), 600)
  }

  const filteredPosts = React.useMemo(() => {
    if (!searchQuery.trim()) return posts
    const lowerQuery = searchQuery.toLowerCase()
    return posts.filter(p => p.content?.toLowerCase().includes(lowerQuery))
  }, [posts, searchQuery])

  // Original empty state check
  const showOriginalEmptyState = posts.length === 0 && !searchQuery.trim()
  
  // Search empty state check
  const showSearchEmptyState = posts.length > 0 && filteredPosts.length === 0 && searchQuery.trim() !== ''

  return (
    <>
      {/* Sticky Header with Search */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        background: '#ffffff',
        padding: '16px',
        borderBottom: '1px solid #d8d8d5',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#37352f', lineHeight: 1.2, margin: 0 }}>Home</h1>
          <p style={{ fontSize: '13px', color: '#787774', marginTop: '2px', marginBottom: 0 }}>Your campus feed</p>
        </div>
        <div className="hidden md:flex items-center relative" style={{ width: '240px' }}>
          <Search style={{ width: '16px', height: '16px', color: '#787774', position: 'absolute', left: '12px' }} />
          <input
            type="text"
            placeholder="Search posts"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: '#f7f7f5',
              border: '1px solid #d8d8d5',
              borderRadius: '9999px',
              padding: '6px 32px',
              fontSize: '14px',
              color: '#37352f',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--notion-blue)')}
            onBlur={e => (e.currentTarget.style.borderColor = '#d8d8d5')}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute', right: '8px', padding: '4px', background: 'transparent', border: 'none', cursor: 'pointer', color: '#787774', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%'
              }}
              onMouseEnter={e => (e.currentTarget.style.color = '#37352f')}
              onMouseLeave={e => (e.currentTarget.style.color = '#787774')}
            >
              <X style={{ width: '14px', height: '14px' }} />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ paddingBottom: '80px' }}>
        {/* Refresh strip */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '8px 0', marginBottom: '4px' }}>
          <button
            onClick={handleManualRefresh}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              color: 'var(--notion-text-secondary)',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              padding: '4px 6px',
              borderRadius: '4px',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
          >
            <RefreshCw style={{ width: '13px', height: '13px', animation: isRefreshing ? 'spin 0.6s linear' : 'none' }} />
            <span>Refresh</span>
          </button>
        </div>

        {showOriginalEmptyState && (
          <div style={{ textAlign: 'center', padding: '64px 0', border: '1px dashed var(--notion-border-strong)', background: 'transparent', borderRadius: '8px', margin: '0 16px' }}>
            <MessageSquareDashed style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>No posts yet</h3>
            <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', maxWidth: '400px', margin: '0 auto' }}>
              Be the first to share something with your campus.
            </p>
          </div>
        )}

        {showSearchEmptyState && (
          <div style={{ textAlign: 'center', padding: '80px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <Search style={{ width: '40px', height: '40px', color: '#9b9a97', marginBottom: '16px' }} />
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#37352f', margin: '0 0 6px' }}>No posts match your search</h3>
            <p style={{ fontSize: '14px', color: '#787774', margin: 0 }}>Try a different keyword</p>
          </div>
        )}

        {!showOriginalEmptyState && !showSearchEmptyState && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredPosts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={currentUserId}
                currentUserProfile={currentUserProfile}
                onDeleteSuccess={handleDeleteSuccess}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sticky Bottom Compose Bar */}
      <div style={{
        position: 'sticky',
        bottom: 0,
        zIndex: 10,
        background: '#ffffff',
        borderTop: '1px solid #d8d8d5',
        width: '100%'
      }}>
        <CreatePostCard user={user || { id: currentUserId }} profile={currentUserProfile} />
      </div>
    </>
  )
}
