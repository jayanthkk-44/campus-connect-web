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
  MessageCircle,
  Copy,
  Check
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PostWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface PostCardProps {
  post: PostWithAuthor
  currentUserId: string
  onDeleteSuccess?: (postId: string) => void
}

export function PostCard({ post, currentUserId, onDeleteSuccess }: PostCardProps) {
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

    const previousIsLiked = isLiked
    const previousLikesCount = likesCount
    const newIsLiked = !previousIsLiked
    const newLikesCount = newIsLiked ? previousLikesCount + 1 : Math.max(0, previousLikesCount - 1)

    // Optimistic UI update
    setIsLiked(newIsLiked)
    setLikesCount(newLikesCount)
    setIsLiking(true)

    try {
      if (newIsLiked) {
        // Insert into post_likes
        const { error: likeError } = await supabase.from('post_likes').insert({
          post_id: post.id,
          user_id: currentUserId,
        })
        if (likeError && !likeError.message.includes('duplicate')) {
          throw likeError
        }
      } else {
        // Delete from post_likes
        const { error: unlikeError } = await supabase
          .from('post_likes')
          .delete()
          .match({ post_id: post.id, user_id: currentUserId })
        if (unlikeError) throw unlikeError
      }

      // Sync post likes_count
      await supabase
        .from('posts')
        .update({ likes_count: newLikesCount })
        .eq('id', post.id)

    } catch (err) {
      console.error('Like toggle error:', err)
      // Rollback on error
      setIsLiked(previousIsLiked)
      setLikesCount(previousLikesCount)
    } finally {
      setIsLiking(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError(null)

    try {
      // 1. If post has image, extract path to cleanup storage
      if (post.image_url) {
        try {
          const url = new URL(post.image_url)
          const pathParts = url.pathname.split('post-images/')
          if (pathParts.length > 1) {
            const storagePath = decodeURIComponent(pathParts[1])
            await supabase.storage.from('post-images').remove([storagePath])
          }
        } catch (e) {
          console.warn('Storage delete cleanup error:', e)
        }
      }

      // 2. Delete post row (RLS enforces user_id = auth.uid())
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
      className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-xl transition-all duration-300 hover:border-white/20 relative group"
    >
      {/* Header with Author and Delete/Actions */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          {/* Author Avatar */}
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-300 text-sm shrink-0 shadow-inner">
            {author?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={author.avatar_url}
                alt={authorName}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              initials
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-white text-sm sm:text-base tracking-tight">
                {authorName}
              </span>
              {isVerified && (
                <span title="Verified VIT Student" className="inline-flex items-center">
                  <CheckCircle2
                    className="w-4 h-4 text-sky-400 fill-sky-400/20 shrink-0"
                  />
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <time dateTime={post.created_at}>
                {formatRelativeTime(post.created_at)}
              </time>
            </div>
          </div>
        </div>

        {/* Delete button (Only for post owner) */}
        {isOwner && (
          <div className="relative">
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="p-2 rounded-xl text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-80 group-hover:opacity-100"
                title="Delete your post"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-neutral-950/90 border border-red-500/30 p-1.5 rounded-xl shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
                <span className="text-[11px] text-red-400 px-1 font-medium">Delete?</span>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-2.5 py-1 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                >
                  {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Yes'}
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="px-2 py-1 bg-white/10 hover:bg-white/20 text-neutral-300 text-xs rounded-lg transition-colors"
                >
                  No
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Error Alert */}
      {deleteError && (
        <div className="mb-3 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Post Text Content */}
      <div className="text-neutral-200 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words mb-4">
        {post.content}
      </div>

      {/* Post Image Attachment */}
      {post.image_url && (
        <div className="mb-4 rounded-xl overflow-hidden border border-white/10 bg-neutral-950/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image_url}
            alt="Post media"
            loading="lazy"
            onClick={() => setImageModalOpen(true)}
            className="w-full max-h-[500px] object-cover rounded-xl cursor-pointer hover:scale-[1.01] transition-transform duration-300"
          />
        </div>
      )}

      {/* Image Lightbox Modal */}
      {imageModalOpen && post.image_url && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setImageModalOpen(false)}
        >
          <div className="relative max-w-5xl max-h-[90vh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt="Post media full size"
              className="max-h-[90vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}

      {/* Post Footer / Actions */}
      <div className="pt-3 border-t border-white/5 flex items-center justify-between text-neutral-400 text-xs sm:text-sm">
        {/* Like Button */}
        <button
          onClick={handleToggleLike}
          disabled={isLiking}
          className={`group/like flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all duration-200 ${
            isLiked
              ? 'text-rose-400 bg-rose-500/10 border border-rose-500/20 font-semibold'
              : 'hover:text-rose-400 hover:bg-white/5 border border-transparent'
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-300 group-hover/like:scale-125 ${
              isLiked ? 'fill-rose-500 text-rose-500 scale-110' : 'text-neutral-400 group-hover/like:text-rose-400'
            }`}
          />
          <span>{likesCount}</span>
        </button>

        {/* Share Button */}
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:text-indigo-400 hover:bg-white/5 border border-transparent transition-colors"
          title="Share post link"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Link Copied!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>
    </article>
  )
}
