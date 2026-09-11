'use client'

import React, { useState } from 'react'
import { CheckCircle2, Download, Trash2, FileText, Loader2, Calendar } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AcademicNoteWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface NoteCardProps {
  note: AcademicNoteWithAuthor
  currentUserId: string
  onDeleteSuccess?: (id: string) => void
}

export function NoteCard({ note, currentUserId, onDeleteSuccess }: NoteCardProps) {
  const supabase = createClient()
  const [isDeleting, setIsDeleting] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadCount, setDownloadCount] = useState(note.download_count)

  const isOwner = currentUserId === note.user_id
  const author = note.profiles
  const authorName = author?.full_name || 'Anonymous Student'
  const isVerified = author?.verified ?? false

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'Unknown size'
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${note.title}"?`)) return
    
    setIsDeleting(true)
    try {
      // 1. Delete file from storage
      if (note.file_url) {
        await supabase.storage.from('notes-files').remove([note.file_url])
      }

      // 2. Delete DB record
      const { error } = await supabase.from('academic_notes').delete().eq('id', note.id)
      if (error) throw error

      if (onDeleteSuccess) {
        onDeleteSuccess(note.id)
      }
    } catch (err) {
      console.error('Delete error:', err)
      alert('Failed to delete note.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      // 1. Get signed URL (valid for 60s)
      const { data, error } = await supabase.storage
        .from('notes-files')
        .createSignedUrl(note.file_url, 60)

      if (error || !data) throw error

      // 2. Increment download count using RPC
      const { error: rpcError } = await supabase.rpc('increment_note_download', { note_id: note.id })
      if (!rpcError) {
        setDownloadCount(prev => prev + 1)
      }

      // 3. Open URL
      window.open(data.signedUrl, '_blank')
      
    } catch (err) {
      console.error('Download error:', err)
      alert('Failed to download file. It might have been removed.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl hover:border-white/20 hover:bg-neutral-900/60 transition-all flex flex-col sm:flex-row gap-5 items-start">
      
      {/* Icon Area */}
      <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
        <FileText className="w-6 h-6" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[10px] font-semibold text-neutral-300 uppercase tracking-wider">
                {note.subject}
              </span>
              <span className="text-xs text-neutral-500 font-medium">
                {note.course}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white leading-tight">
              {note.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="p-2 text-neutral-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Delete note"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-70"
            >
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span className="hidden sm:inline">Download</span>
            </button>
          </div>
        </div>

        {note.description && (
          <p className="text-sm text-neutral-400 line-clamp-2 mb-4">
            {note.description}
          </p>
        )}

        <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/5">
          {/* Author Info */}
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10">
              {author?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={author.avatar_url} alt="" className="w-full h-full object-cover rounded-md" />
              ) : (
                <span className="text-[10px] text-indigo-300 font-bold">{authorName.charAt(0)}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-neutral-300">{authorName}</span>
              {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
            </div>
          </div>

          {/* Meta Data */}
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" />
              {formatFileSize(note.file_size_bytes)}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-emerald-400/80">
              <Download className="w-3.5 h-3.5" />
              {downloadCount}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatRelativeTime(note.created_at)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
