'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { X, UploadCloud, FileText, Loader2, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Tag } from '@/lib/types'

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
  const [semester, setSemester] = useState('')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  
  const [availableTags, setAvailableTags] = useState<Tag[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && availableTags.length === 0) {
      supabase.from('tags').select('*').order('name').then(({ data }) => {
        if (data) setAvailableTags(data)
      })
    }
  }, [isOpen, supabase, availableTags.length])

  if (!isOpen) return null

  const resetForm = () => {
    setTitle('')
    setSubject('')
    setCourse('')
    setSemester('')
    setDescription('')
    setSelectedFile(null)
    setSelectedTagIds([])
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
      const { data: newNote, error: insertError } = await supabase.from('academic_notes').insert({
        user_id: userId,
        title: title.trim(),
        subject: subject.trim(),
        course: course.trim(),
        description: description.trim() || null,
        file_url: filePath,
        file_size_bytes: selectedFile.size,
        download_count: 0,
        semester: semester
      }).select().single()

      if (insertError) throw insertError

      // 3. Insert tags
      if (selectedTagIds.length > 0 && newNote) {
        const tagInserts = selectedTagIds.map(tagId => ({ note_id: newNote.id, tag_id: tagId }))
        const { error: tagError } = await supabase.from('note_tags').insert(tagInserts)
        if (tagError) {
          console.error('Failed to insert note tags:', tagError)
        }
      }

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
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', background: 'rgba(15, 15, 15, 0.5)', overflowY: 'auto' }}>
      <div style={{ background: '#ffffff', border: '1px solid var(--notion-border)', borderRadius: '8px', boxShadow: '0 4px 24px rgba(0, 0, 0, 0.08)', padding: '24px', width: '100%', maxWidth: '560px', position: 'relative', margin: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--notion-border)', paddingBottom: '20px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--notion-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen style={{ width: '20px', height: '20px', color: 'var(--notion-text-primary)' }} />
            Upload Resource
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
                  placeholder="e.g. Midterm Study Guide"
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Subject Category</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Computer Science"
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Course Name / Code</label>
                <input
                  type="text"
                  required
                  value={course}
                  onChange={e => setCourse(e.target.value)}
                  placeholder="e.g. Data Structures (CSE2003)"
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Semester</label>
                <select
                  required
                  value={semester}
                  onChange={e => setSemester(e.target.value)}
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none', cursor: 'pointer' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                >
                  <option value="" disabled>Select semester...</option>
                  {['1', '2', '3', '4', '5', '6', '7', '8'].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
            </div>

            {/* Right Col - File & Description */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Briefly describe what this resource covers..."
                  style={{ width: '100%', flex: 1, background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none', resize: 'vertical', minHeight: '80px' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>File (PDF only)</label>
                {!selectedFile ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    style={{ border: '1px dashed var(--notion-border-strong)', borderRadius: '6px', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--notion-bg-secondary)', cursor: 'pointer' }}
                  >
                    <div style={{ width: '40px', height: '40px', background: 'var(--notion-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                      <UploadCloud style={{ width: '20px', height: '20px', color: 'var(--notion-text-tertiary)' }} />
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--notion-text-primary)' }}>Click to select PDF</span>
                    <span style={{ fontSize: '12px', color: 'var(--notion-text-tertiary)', marginTop: '4px' }}>Max 25MB</span>
                  </div>
                ) : (
                  <div style={{ borderRadius: '6px', border: '1px solid var(--notion-border)', background: 'var(--notion-bg-secondary)', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileText style={{ width: '20px', height: '20px', color: '#ef4444' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '14px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selectedFile.name}</p>
                      <p style={{ fontSize: '12px', color: 'var(--notion-text-secondary)', margin: 0 }}>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      style={{ padding: '6px', background: 'transparent', color: 'var(--notion-text-secondary)', borderRadius: '4px', border: 'none', cursor: 'pointer', flexShrink: 0 }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                    >
                      <X style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="application/pdf"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Tags (Optional)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '8px' }}>
                  {availableTags.map(tag => {
                    const isSelected = selectedTagIds.includes(tag.id)
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => setSelectedTagIds(prev => isSelected ? prev.filter(id => id !== tag.id) : [...prev, tag.id])}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          border: isSelected ? `1px solid ${tag.color}` : '1px solid #d8d8d5',
                          background: isSelected ? `${tag.color}26` : 'transparent',
                          color: isSelected ? tag.color : '#787774',
                          transition: 'all 0.2s',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {tag.name}
                      </button>
                    )
                  })}
                </div>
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
              {isSubmitting ? 'Uploading...' : 'Upload Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
