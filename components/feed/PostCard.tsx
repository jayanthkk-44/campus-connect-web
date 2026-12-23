'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Heart,
  Trash2,
  Share2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  MoreHorizontal,
  MessageSquare
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PostWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'
import { Profile } from '@/lib/types'

const formatShortTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) return 'now'
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${diffInMinutes}m`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${diffInDays}d`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface PostCardProps {
  post: PostWithAuthor
  currentUserId: string
  currentUserProfile?: any
  onDeleteSuccess?: (postId: string) => void
}

export function PostCard({ post, currentUserId, currentUserProfile, onDeleteSuccess }: PostCardProps) {
  const router = useRouter()
  const supabase = createClient()

  const [isLiked, setIsLiked] = useState(post.is_liked || false)
  const [likesCount, setLikesCount] = useState(post.likes_count || 0)
  const [isLiking, setIsLiking] = useState(false)

  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [copied, setCopied] = useState(false)
  const [imageModalOpen, setImageModalOpen] = useState(false)

  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<any[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [isReplying, setIsReplying] = useState(false)
  const [commentCount, setCommentCount] = useState(post.comments_count || 0)

  const [commentToDelete, setCommentToDelete] = useState<string | null>(null)
  const [isDeletingComment, setIsDeletingComment] = useState<string | null>(null)

  const handleDeleteComment = async (commentId: string) => {
    setIsDeletingComment(commentId)
    try {
      const { error } = await supabase.from('post_comments').delete().eq('id', commentId)
      if (error) throw error
      setComments((prev: any[]) => prev.filter(c => c.id !== commentId))
      setCommentCount((prev: number) => Math.max(0, prev - 1))
    } catch (err: any) {
      console.error('Delete comment error:', err)
      alert('Failed to delete comment')
    } finally {
      setIsDeletingComment(null)
      setCommentToDelete(null)
    }
  }

  const toggleComments = async () => {
    if (!showComments) {
      setShowComments(true)
      if (comments.length === 0) {
        setLoadingComments(true)
        try {
          const { data, error } = await supabase
            .from('post_comments')
            .select('*, author:profiles!post_comments_user_id_fkey(id, full_name, avatar_url, verified)')
            .eq('post_id', post.id)
            .order('created_at', { ascending: true })
          
          if (error) {
            const { data: fallbackData } = await supabase
              .from('post_comments')
              .select('*, author:profiles!user_id(id, full_name, avatar_url, verified)')
              .eq('post_id', post.id)
              .order('created_at', { ascending: true })
            if (fallbackData) setComments(fallbackData)
          } else if (data) {
            setComments(data)
          }
        } catch (err) {
          console.error(err)
        } finally {
          setLoadingComments(false)
        }
      }
    } else {
      setShowComments(false)
    }
  }

  const submitReply = async () => {
    if (!replyContent.trim() || isReplying) return
    setIsReplying(true)
    try {
      const { data, error } = await supabase
        .from('post_comments')
        .insert({
          post_id: post.id,
          user_id: currentUserId,
          content: replyContent.trim()
        })
        .select('*, author:profiles!post_comments_user_id_fkey(id, full_name, avatar_url, verified)')
        .single()
      
      let insertedComment = data
      if (error) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('post_comments')
          .insert({
            post_id: post.id,
            user_id: currentUserId,
            content: replyContent.trim()
          })
          .select('*, author:profiles!user_id(id, full_name, avatar_url, verified)')
          .single()
        if (fallbackError) throw fallbackError
        insertedComment = fallbackData
      }
      
      setComments((prev: any[]) => [...prev, insertedComment])
      setReplyContent('')
      setCommentCount((prev: number) => prev + 1)
    } catch (err) {
      console.error(err)
    } finally {
      setIsReplying(false)
    }
  }

  const isOwner = currentUserId === post.user_id
  const author = post.profiles
  const authorName = author?.full_name || 'VITian'
  const isVerified = author?.verified ?? false

  const initials = authorName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const handleToggleLike = async () => {
    if (isLiking) return

    setIsLiking(true)

    try {
      if (!isLiked) {
        // Insert like
        const { error: likeError } = await supabase.from('post_likes').insert({
          post_id: post.id,
          user_id: currentUserId,
        })
        
        if (likeError && !likeError.message.includes('duplicate')) {
          throw likeError
        }

        setLikesCount(prev => prev + 1)
        setIsLiked(true)
      } else {
        // Delete like
        const { error: unlikeError } = await supabase
          .from('post_likes')
          .delete()
          .match({ post_id: post.id, user_id: currentUserId })
          
        if (unlikeError) throw unlikeError

        setLikesCount(prev => Math.max(0, prev - 1))
        setIsLiked(false)
      }
    } catch (err) {
      console.error('Like toggle error:', err)
      alert('Failed to update like status')
    } finally {
      setIsLiking(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError(null)

    try {
      if (post.media_url) {
        try {
          const url = new URL(post.media_url)
          const pathParts = url.pathname.split('post-images/')
          if (pathParts.length > 1) {
            const storagePath = decodeURIComponent(pathParts[1])
            await supabase.storage.from('post-images').remove([storagePath])
          }
        } catch (e) {
          console.warn('Storage delete cleanup error:', e)
        }
      }

      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id)

      if (error) throw error

      if (onDeleteSuccess) {
        onDeleteSuccess(post.id)
      } else {
        router.refresh()
      }
    } catch (err: any) {
      console.error('Delete post error:', err)
      setDeleteError(err.message || 'Failed to delete post.')
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(`${window.location.origin}/feed#post-${post.id}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <article
      id={`post-${post.id}`}
      style={{
        background: '#fff',
        borderBottom: '1px solid #e9e9e7',
        padding: '16px',
        transition: 'background 0.2s',
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#fafafa'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#fff'}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Avatar */}
          <div
            style={{
              width: '36px', height: '36px', borderRadius: '50%',
              background: 'var(--notion-blue-light)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, color: 'var(--notion-blue)',
              overflow: 'hidden', flexShrink: 0,
            }}
          >
            {author?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={author.avatar_url} alt={authorName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initials
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: '15px', color: '#37352f', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
              {authorName}
            </span>
            {isVerified && (
              <CheckCircle2 style={{ width: '15px', height: '15px', color: '#2383e2', flexShrink: 0 }} />
            )}
            <span style={{ color: '#787774', margin: '0 2px' }}>·</span>
            <time
              dateTime={post.created_at}
              style={{ fontSize: '15px', color: '#787774' }}
            >
              {formatShortTime(post.created_at)}
            </time>
          </div>
        </div>

        {/* Post Owner Menu */}
        {isOwner && (
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
              title="More options"
              style={{ padding: '4px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--notion-text-secondary)' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <MoreHorizontal style={{ width: '16px', height: '16px' }} />
            </button>
            
            {showDeleteConfirm && (
              <div style={{ position: 'absolute', top: '100%', right: '0', marginTop: '4px', background: '#fff', border: '1px solid var(--notion-border)', borderRadius: '6px', padding: '4px', minWidth: '120px', zIndex: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '6px 8px', background: 'transparent', color: 'var(--notion-red)', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer', textAlign: 'left' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                >
                  {isDeleting ? <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '14px', height: '14px' }} />}
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Error */}
      {deleteError && (
        <div style={{ marginBottom: '8px', padding: '8px 10px', borderRadius: '4px', background: '#fef2f2', border: '1px solid #fecaca', color: 'var(--notion-red)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle style={{ width: '14px', height: '14px', flexShrink: 0 }} />
          {deleteError}
        </div>
      )}

      {/* Content */}
      <div style={{ fontSize: '15px', color: 'var(--notion-text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: '12px 0' }}>
        {post.content}
      </div>

      {/* Image */}
      {post.media_url && (
        <div style={{ marginBottom: '12px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--notion-border)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.media_url}
            alt="Post media"
            loading="lazy"
            onClick={() => setImageModalOpen(true)}
            style={{ width: '100%', maxHeight: '500px', objectFit: 'cover', display: 'block', cursor: 'pointer' }}
          />
        </div>
      )}

      {/* Image Lightbox */}
      {imageModalOpen && post.media_url && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(15,15,15,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', cursor: 'zoom-out' }}
          onClick={() => setImageModalOpen(false)}
        >
          <div style={{ maxWidth: '1000px', maxHeight: '90vh' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.media_url}
              alt="Post media full size"
              style={{ maxHeight: '90vh', maxWidth: '100%', borderRadius: '6px', objectFit: 'contain', border: '1px solid var(--notion-border)' }}
            />
          </div>
        </div>
      )}

      <div style={{ borderBottom: '1px solid var(--notion-border)', marginBottom: '8px' }} />

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Like */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleToggleLike()
          }}
          disabled={isLiking}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 8px',
            borderRadius: '4px',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            fontSize: '13px',
            color: isLiked ? '#eb5757' : 'var(--notion-text-secondary)',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)';
            if (!isLiked) (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-primary)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            if (!isLiked) (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-secondary)';
          }}
        >
          <Heart style={{ width: '16px', height: '16px', fill: isLiked ? '#eb5757' : 'none', color: isLiked ? '#eb5757' : 'inherit' }} />
          <span>{likesCount}</span>
        </button>

        {/* Comment */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            toggleComments()
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '13px', color: showComments ? '#2383e2' : 'var(--notion-text-secondary)' }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)';
            (e.currentTarget as HTMLElement).style.color = '#2383e2';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.color = showComments ? '#2383e2' : 'var(--notion-text-secondary)';
          }}
        >
          <MessageSquare style={{ width: '16px', height: '16px' }} />
          <span>{commentCount}</span>
        </button>

        {/* Share */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleShare()
          }}
          title="Share post link"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '13px', color: copied ? 'var(--notion-green)' : 'var(--notion-text-secondary)' }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)';
            if (!copied) (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-primary)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            if (!copied) (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-secondary)';
          }}
        >
          {copied ? (
            <>
              <Check style={{ width: '16px', height: '16px' }} />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Share2 style={{ width: '16px', height: '16px' }} />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {/* Inline Comments */}
      {showComments && (
        <div style={{ marginTop: '16px', borderTop: '1px solid #e9e9e7', paddingTop: '16px' }}>
          {/* Reply Composer */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div
              style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: 'rgba(35, 131, 226, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '12px', fontWeight: 600, color: '#2383e2', flexShrink: 0, overflow: 'hidden'
              }}
            >
              {currentUserProfile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentUserProfile.avatar_url} alt="You" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (currentUserProfile?.full_name || 'U')[0].toUpperCase()
              )}
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                value={replyContent}
                onChange={e => {
                  setReplyContent(e.target.value)
                  e.target.style.height = 'auto'
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`
                }}
                placeholder="Post your reply"
                rows={1}
                style={{
                  width: '100%', border: 'none', background: 'transparent', resize: 'none',
                  fontSize: '15px', color: '#37352f', outline: 'none', padding: '8px 0', fontFamily: 'inherit'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={submitReply}
                  disabled={!replyContent.trim() || isReplying}
                  style={{
                    padding: '6px 16px', background: !replyContent.trim() || isReplying ? '#a5d0f5' : '#2383e2', color: '#fff',
                    borderRadius: '9999px', border: 'none', fontSize: '14px', fontWeight: 700, cursor: !replyContent.trim() || isReplying ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px'
                  }}
                  onMouseEnter={e => { if (replyContent.trim() && !isReplying) (e.currentTarget as HTMLElement).style.background = '#1a75d1' }}
                  onMouseLeave={e => { if (replyContent.trim() && !isReplying) (e.currentTarget as HTMLElement).style.background = '#2383e2' }}
                >
                  {isReplying && <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />}
                  Reply
                </button>
              </div>
            </div>
          </div>

          {/* Comments List */}
          {loadingComments ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '16px' }}>
              <Loader2 style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite', color: 'var(--notion-text-tertiary)' }} />
            </div>
          ) : comments.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--notion-text-tertiary)', fontSize: '14px', padding: '16px 0' }}>
              No replies yet
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {comments.map(comment => {
                const cAuthor = comment.author
                const cAuthorName = cAuthor?.full_name || 'Student'
                return (
                  <div key={comment.id} style={{ display: 'flex', gap: '10px' }}>
                    <div
                      style={{
                        width: '32px', height: '32px', borderRadius: '50%', background: 'var(--notion-blue-light)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: 'var(--notion-blue)', flexShrink: 0, overflow: 'hidden'
                      }}
                    >
                      {cAuthor?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cAuthor.avatar_url} alt={cAuthorName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        cAuthorName.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontWeight: 600, fontSize: '14px', color: '#37352f', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cAuthorName}</span>
                          <time style={{ fontSize: '12px', color: '#787774', whiteSpace: 'nowrap' }}>· {formatShortTime(comment.created_at)}</time>
                        </div>
                        {comment.user_id === currentUserId && (
                          <div style={{ position: 'relative' }}>
                            <button
                              onClick={() => setCommentToDelete(commentToDelete === comment.id ? null : comment.id)}
                              title="Delete comment"
                              style={{
                                padding: '4px', borderRadius: '9999px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--notion-text-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                              }}
                              onMouseEnter={e => {
                                (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-primary)';
                                (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,0.04)';
                              }}
                              onMouseLeave={e => {
                                (e.currentTarget as HTMLElement).style.color = 'var(--notion-text-tertiary)';
                                (e.currentTarget as HTMLElement).style.background = 'transparent';
                              }}
                            >
                              <Trash2 style={{ width: '14px', height: '14px' }} />
                            </button>
                            {commentToDelete === comment.id && (
                              <div style={{ position: 'absolute', top: '100%', right: '0', marginTop: '4px', background: '#fff', border: '1px solid var(--notion-border)', borderRadius: '6px', padding: '4px', minWidth: '120px', zIndex: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                                <button
                                  onClick={() => handleDeleteComment(comment.id)}
                                  disabled={isDeletingComment === comment.id}
                                  style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '6px 8px', background: 'transparent', color: 'var(--notion-red)', border: 'none', borderRadius: '4px', fontSize: '13px', cursor: 'pointer', textAlign: 'left' }}
                                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
                                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                                >
                                  {isDeletingComment === comment.id ? <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '14px', height: '14px' }} />}
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: '15px', color: '#37352f', marginTop: '2px', lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {comment.content}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </article>
  )
}
