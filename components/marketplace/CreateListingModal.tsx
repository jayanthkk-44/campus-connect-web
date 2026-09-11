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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-neutral-900 border border-white/10 rounded-3xl w-full max-w-2xl shadow-2xl relative my-auto">
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            Create a Listing
          </h2>
          <button 
            onClick={handleClose}
            className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Col - Details */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Engineering Mathematics 1"
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Price (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={price}
                  onChange={e => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white transition-colors appearance-none"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Right Col - Image & Description */}
            <div className="space-y-4 flex flex-col">
              <div className="flex-1 flex flex-col">
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Description</label>
                <textarea
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Condition, year, etc..."
                  className="w-full flex-1 px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors resize-none min-h-[100px]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Image (Optional)</label>
                {!previewUrl ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center bg-neutral-950/50 hover:bg-neutral-950 cursor-pointer transition-colors group"
                  >
                    <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center mb-2 group-hover:bg-white/10 transition-colors">
                      <UploadCloud className="w-5 h-5 text-neutral-400 group-hover:text-indigo-400 transition-colors" />
                    </div>
                    <span className="text-sm font-medium text-neutral-300 group-hover:text-white transition-colors">Click to upload</span>
                    <span className="text-xs text-neutral-500 mt-1">PNG, JPG, WEBP up to 5MB</span>
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-white/10 aspect-video bg-neutral-950 flex items-center justify-center group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
                      className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500 text-white rounded-lg backdrop-blur-md transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-xl font-medium text-neutral-300 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Posting...' : 'Post Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
