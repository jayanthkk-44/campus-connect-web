'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { X, Image as ImageIcon, Loader2, DollarSign, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface CreateListingModalProps {
  userId: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const CATEGORIES = ['Textbooks', 'Dorm Goods', 'Electronics', 'Clothing', 'Sports', 'Other']

export function CreateListingModal({ userId, isOpen, onClose, onSuccess }: CreateListingModalProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setPrice('')
    setCategory(CATEGORIES[0])
    setSelectedFile(null)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB.')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !description.trim() || !price || isNaN(Number(price))) {
      setError('Please fill all required fields correctly.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      let uploadedImageUrl: string | null = null

      // Upload image
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop()
        const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`
        const filePath = `${userId}/${cleanFileName}`

        const { error: uploadError } = await supabase.storage
          .from('marketplace-images')
          .upload(filePath, selectedFile, { cacheControl: '3600', upsert: false })

        if (uploadError) throw new Error(`Failed to upload image: ${uploadError.message}`)

        const { data: publicUrlData } = supabase.storage
          .from('marketplace-images')
          .getPublicUrl(filePath)

        uploadedImageUrl = publicUrlData.publicUrl
      }

      // Insert listing
      const { error: insertError } = await supabase.from('marketplace_listings').insert({
        user_id: userId,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        category,
        image_url: uploadedImageUrl,
        status: 'available'
      })

      if (insertError) throw insertError

      resetForm()
      if (onSuccess) onSuccess()
      onClose()
      router.refresh()
    } catch (err: any) {
      console.error('Create listing error:', err)
      setError(err.message || 'Failed to create listing.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', background: 'rgba(15, 15, 15, 0.5)', overflowY: 'auto' }}>
      <div style={{ background: '#ffffff', border: '1px solid var(--notion-border)', borderRadius: '8px', boxShadow: '0 4px 24px rgba(0, 0, 0, 0.08)', padding: '24px', width: '100%', maxWidth: '560px', position: 'relative', margin: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--notion-border)', paddingBottom: '20px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--notion-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <DollarSign style={{ width: '20px', height: '20px', color: 'var(--notion-text-primary)' }} />
            Create a Listing
          </h2>
          <button 
            onClick={handleClose}
            style={{ padding: '4px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--notion-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
          >
            <X style={{ width: '16px', height: '16px' }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div style={{ padding: '12px 16px', background: '#fee2e2', border: '1px solid #fecaca', color: '#ef4444', fontSize: '14px', borderRadius: '6px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {/* Left Col - Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Engineering Mathematics 1"
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Price (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.00"
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Col - Image & Description */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Description</label>
                <textarea
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Condition, year, etc..."
                  style={{ width: '100%', flex: 1, background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none', resize: 'vertical', minHeight: '100px' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Image (Optional)</label>
                {!previewUrl ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    style={{ border: '1px dashed var(--notion-border-strong)', borderRadius: '6px', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--notion-bg-secondary)', cursor: 'pointer' }}
                  >
                    <div style={{ width: '40px', height: '40px', background: 'var(--notion-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                      <UploadCloud style={{ width: '20px', height: '20px', color: 'var(--notion-text-tertiary)' }} />
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--notion-text-primary)' }}>Click to upload</span>
                    <span style={{ fontSize: '12px', color: 'var(--notion-text-tertiary)', marginTop: '4px' }}>PNG, JPG, WEBP up to 5MB</span>
                  </div>
                ) : (
                  <div style={{ position: 'relative', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--notion-border)', aspectRatio: '16/9', background: 'var(--notion-bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      type="button"
                      onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                      style={{ position: 'absolute', top: '8px', right: '8px', padding: '6px', background: 'rgba(0,0,0,0.6)', color: '#fff', borderRadius: '4px', border: 'none', cursor: 'pointer' }}
                    >
                      <X style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={handleClose}
              style={{ background: 'transparent', color: 'var(--notion-text-secondary)', padding: '8px 16px', borderRadius: '6px', fontWeight: 500, fontSize: '14px', border: 'none', cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--notion-blue)', color: '#ffffff', padding: '8px 16px', borderRadius: '6px', fontWeight: 500, fontSize: '14px', border: 'none', cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
            >
              {isSubmitting && <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />}
              {isSubmitting ? 'Posting...' : 'Post Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
