'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, X, Send, Loader2, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'

interface CreatePostCardProps {
  user: {
    id: string
    email?: string
  }
  profile: Profile | null
}

export function CreatePostCard({ user, profile }: CreatePostCardProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [content, setContent] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const displayName = profile?.full_name || user.email?.split('@')[0] || 'Student'
  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    // Limit to 5MB and image types
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, GIF).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB.')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const removeSelectedImage = () => {
    setSelectedFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() && !selectedFile) {
      setError('Please write something or attach an image.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      let uploadedImageUrl: string | null = null

      // 1. Upload image if present
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop()
        const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
        const filePath = `${user.id}/${cleanFileName}`

        const { error: uploadError } = await supabase.storage
          .from('post-images')
          .upload(filePath, selectedFile, {
            cacheControl: '3600',
            upsert: false,
          })

        if (uploadError) {
          console.warn('Storage upload error:', uploadError)
          throw new Error(`Failed to upload image: ${uploadError.message}`)
        }

        const { data: publicUrlData } = supabase.storage
          .from('post-images')
          .getPublicUrl(filePath)

        uploadedImageUrl = publicUrlData.publicUrl
      }

      // 2. Insert post row into posts table
      const { error: insertError } = await supabase.from('posts').insert({
        user_id: user.id,
        content: content.trim(),
        image_url: uploadedImageUrl,
        likes_count: 0,
      })

      if (insertError) {
        throw new Error(insertError.message)
      }

      // 3. Reset form
      setContent('')
      removeSelectedImage()
      router.refresh()
    } catch (err: any) {
      console.error('Post creation error:', err)
      setError(err.message || 'Failed to create post. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-neutral-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden group">
      <div className="absolute -right-20 -top-20 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3.5">
          {/* User Avatar */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-300 text-sm shrink-0 mt-1">
            {profile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={displayName} className="w-full h-full object-cover rounded-xl" />
            ) : (
              initials
            )}
          </div>

          {/* Text Area */}
          <div className="flex-1">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`What's happening on campus, ${displayName.split(' ')[0]}?`}
              rows={3}
              className="w-full bg-transparent border-0 resize-none text-white placeholder-neutral-500 focus:outline-none focus:ring-0 text-base sm:text-base leading-relaxed"
            />
          </div>
        </div>

        {/* Image Preview if selected */}
        {previewUrl && (
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-neutral-950/50 max-h-80 flex items-center justify-center group/preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Upload preview"
              className="w-full max-h-80 object-cover rounded-xl"
            />
            <button
              type="button"
              onClick={removeSelectedImage}
              className="absolute top-3 right-3 p-2 bg-neutral-900/80 hover:bg-red-500 text-white rounded-full backdrop-blur-md border border-white/20 transition-all shadow-lg"
              title="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs sm:text-sm">
            {error}
          </div>
        )}

        {/* Actions bar */}
        <div className="pt-3 border-t border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
              id="post-image-upload"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-neutral-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors border border-transparent hover:border-indigo-500/20"
            >
              <ImageIcon className="w-4 h-4" />
              <span>{selectedFile ? 'Change Image' : 'Attach Photo'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || (!content.trim() && !selectedFile)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-indigo-600/40"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Posting...</span>
              </>
            ) : (
              <>
                <span>Post</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
