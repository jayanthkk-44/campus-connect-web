'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Image as ImageIcon, X, Loader2, Smile } from 'lucide-react'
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
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  const EMOJIS = ['😀', '😂', '🥲', '😍', '🔥', '💯', '✨', '🎉', '👍', '👏', '🙌', '💪', '🚀', '📚', '🎓', '💻', '☕', '🍕', '⚽', '🎵', '📷', '🎨', '🌟', '❤️']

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

      const { error: insertError } = await supabase.from('posts').insert({
        user_id: user.id,
        content: content.trim(),
        media_url: uploadedImageUrl,
        likes_count: 0,
      })

      if (insertError) {
        throw new Error(insertError.message)
      }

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
    <div
      style={{
        padding: '12px 16px',
        background: '#fff',
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* Image Preview */}
        {previewUrl && (
          <div
            style={{
              marginBottom: '12px',
              position: 'relative',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid #e9e9e7',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Upload preview" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', display: 'block' }} />
            <button
              type="button"
              onClick={removeSelectedImage}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'rgba(15, 15, 15, 0.75)',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(15, 15, 15, 0.9)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(15, 15, 15, 0.75)'}
            >
              <X style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            style={{
              marginBottom: '12px',
              padding: '8px 10px',
              borderRadius: '4px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: 'var(--notion-red)',
              fontSize: '13px',
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {/* Avatar */}
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '9999px',
              background: 'rgba(35, 131, 226, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 600,
              color: '#2383e2',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            {profile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initials
            )}
          </div>

          {/* Text Area */}
          <textarea
            value={content}
            onChange={e => {
              setContent(e.target.value)
              e.target.style.height = '40px' // Reset to recalculate
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
            }}
            placeholder={`What's happening?`}
            rows={1}
            className="placeholder-[#9b9a97]"
            style={{
              flex: 1,
              background: '#f7f7f5',
              border: '1px solid transparent',
              borderRadius: '20px',
              resize: 'none',
              fontSize: '15px',
              color: '#37352f',
              outline: 'none',
              lineHeight: 1.4,
              fontFamily: 'inherit',
              padding: '9px 16px',
              minHeight: '40px',
              transition: 'border-color 0.2s',
            }}
            onFocus={e => e.currentTarget.style.borderColor = 'var(--notion-blue)'}
            onBlur={e => e.currentTarget.style.borderColor = 'transparent'}
          />

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} id="post-image-upload" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Add photo"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px',
                borderRadius: '50%',
                border: 'none',
                background: 'transparent',
                color: '#2383e2',
                cursor: 'pointer',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(35, 131, 226, 0.1)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <ImageIcon style={{ width: '20px', height: '20px' }} />
            </button>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                title="Add emoji"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '6px',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'transparent',
                  color: '#2383e2',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(35, 131, 226, 0.1)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
              >
                <Smile style={{ width: '20px', height: '20px' }} />
              </button>

              {showEmojiPicker && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 40 }}
                    onClick={() => setShowEmojiPicker(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      right: 0,
                      marginBottom: '8px',
                      background: '#fff',
                      border: '1px solid #e9e9e7',
                      borderRadius: '8px',
                      padding: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(6, 1fr)',
                      gap: '4px',
                      zIndex: 50,
                      width: '240px'
                    }}
                  >
                    {EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setContent(prev => prev + emoji)
                          setShowEmojiPicker(false)
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          fontSize: '20px',
                          cursor: 'pointer',
                          padding: '4px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f7f7f5'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || (!content.trim() && !selectedFile)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 16px',
                background: (isSubmitting || (!content.trim() && !selectedFile)) ? '#a5d0f5' : '#2383e2',
                color: '#fff',
                fontWeight: 700,
                fontSize: '14px',
                border: 'none',
                borderRadius: '9999px',
                cursor: (isSubmitting || (!content.trim() && !selectedFile)) ? 'not-allowed' : 'pointer',
                marginLeft: '4px'
              }}
              onMouseEnter={e => { if (!isSubmitting && (content.trim() || selectedFile)) (e.currentTarget as HTMLElement).style.background = '#1a75d1' }}
              onMouseLeave={e => { if (!isSubmitting && (content.trim() || selectedFile)) (e.currentTarget as HTMLElement).style.background = '#2383e2' }}
            >
              {isSubmitting ? (
                <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />
              ) : (
                <span>Post</span>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
