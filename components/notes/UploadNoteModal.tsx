'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { X, UploadCloud, FileText, Loader2, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface UploadNoteModalProps {
  userId: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

const MAX_FILE_SIZE = 25 * 1024 * 1024 // 25MB

export function UploadNoteModal({ userId, isOpen, onClose, onSuccess }: UploadNoteModalProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [course, setCourse] = useState('')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const resetForm = () => {
    setTitle('')
    setSubject('')
    setCourse('')
    setDescription('')
    setSelectedFile(null)
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      setError('Only PDF files are allowed.')
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('File size must be less than 25MB.')
      return
    }

    setSelectedFile(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !subject.trim() || !course.trim() || !selectedFile) {
      setError('Please fill all required fields and select a PDF file.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      // 1. Upload to storage
      const fileExt = 'pdf'
      // use crypto.randomUUID() if available, otherwise fallback to Date.now() + Math.random()
      const uuid = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const filePath = `${userId}/${uuid}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('notes-files')
        .upload(filePath, selectedFile, { cacheControl: '3600', upsert: false })

      if (uploadError) throw new Error(`Failed to upload file: ${uploadError.message}`)

      // Note: We DO NOT get public URL because the bucket is private.
      // We just store the path `filePath` in the `file_url` column.

      // 2. Insert into database
      const { error: insertError } = await supabase.from('academic_notes').insert({
        user_id: userId,
        title: title.trim(),
        subject: subject.trim(),
        course: course.trim(),
        description: description.trim() || null,
        file_url: filePath,
        file_size_bytes: selectedFile.size,
        download_count: 0
      })

      if (insertError) throw insertError

      resetForm()
      if (onSuccess) onSuccess()
      onClose()
      router.refresh()
    } catch (err: any) {
      console.error('Upload note error:', err)
      setError(err.message || 'Failed to upload note.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-neutral-900 border border-white/10 rounded-3xl w-full max-w-2xl shadow-2xl relative my-auto">
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Upload Resource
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
                  placeholder="e.g. Midterm Study Guide"
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Subject Category</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Computer Science"
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Course Name / Code</label>
                <input
                  type="text"
                  required
                  value={course}
                  onChange={e => setCourse(e.target.value)}
                  placeholder="e.g. Data Structures (CSE2003)"
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                />
              </div>
            </div>

            {/* Right Col - File & Description */}
            <div className="space-y-4 flex flex-col">
              <div className="flex-1 flex flex-col">
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Briefly describe what this resource covers..."
                  className="w-full flex-1 px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors resize-none min-h-[80px]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">File (PDF only)</label>
                {!selectedFile ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center bg-neutral-950/50 hover:bg-neutral-950 cursor-pointer transition-colors group"
                  >
                    <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center mb-2 group-hover:bg-white/10 transition-colors">
                      <UploadCloud className="w-5 h-5 text-neutral-400 group-hover:text-indigo-400 transition-colors" />
                    </div>
                    <span className="text-sm font-medium text-neutral-300 group-hover:text-white transition-colors">Click to select PDF</span>
                    <span className="text-xs text-neutral-500 mt-1">Max 25MB</span>
                  </div>
                ) : (
                  <div className="relative rounded-xl border border-white/10 bg-neutral-950 p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{selectedFile.name}</p>
                      <p className="text-xs text-neutral-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-neutral-400 hover:text-white shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="application/pdf"
                  onChange={handleFileSelect}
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
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-semibold transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Uploading...' : 'Upload Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
