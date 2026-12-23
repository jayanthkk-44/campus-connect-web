'use client'

import React, { useState } from 'react'
import { CheckCircle2, Download, Trash2, FileText, Loader2, ChevronRight, Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AcademicNoteWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface NoteCardProps {
  note: AcademicNoteWithAuthor
  currentUserId: string
  onDeleteSuccess?: (id: string) => void
  isExpanded?: boolean
  onToggleExpand?: () => void
}

export function NoteCard({ note, currentUserId, onDeleteSuccess, isExpanded = false, onToggleExpand }: NoteCardProps) {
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
      if (note.file_url) {
        await supabase.storage.from('notes-files').remove([note.file_url])
      }
      const { error } = await supabase.from('academic_notes').delete().eq('id', note.id)
      if (error) throw error
      if (onDeleteSuccess) onDeleteSuccess(note.id)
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
      const { data, error } = await supabase.storage
        .from('notes-files')
        .createSignedUrl(note.file_url, 60)

      if (error || !data) throw error

      const { error: rpcError } = await supabase.rpc('increment_note_download', { note_id: note.id })
      if (!rpcError) {
        setDownloadCount(prev => prev + 1)
      }

      window.open(data.signedUrl, '_blank')
    } catch (err) {
      console.error('Download error:', err)
      alert('Failed to download file. It might have been removed.')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div
        onClick={onToggleExpand}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          padding: '16px 12px',
          borderBottom: '1px solid #e9e9e7',
          transition: 'background 0.2s',
          borderRadius: '6px',
          cursor: onToggleExpand ? 'pointer' : 'default'
        }}
        onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f5')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        {/* Chevron Icon */}
        <ChevronRight style={{ width: '16px', height: '16px', color: '#787774', transition: 'transform 150ms ease', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', flexShrink: 0 }} />

        {/* PDF Icon */}
      <FileText style={{ width: '20px', height: '20px', color: '#787774', flexShrink: 0 }} />

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', margin: '0 0 4px 0' }}>
          {note.title}
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '13px', color: '#787774' }}>
          <span>{note.subject}</span>
          <span>·</span>
          <span>{note.course}</span>
          {note.semester && (
            <>
              <span>·</span>
              <span>Sem {note.semester}</span>
            </>
          )}
        </div>

        {note.note_tags && note.note_tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
            {note.note_tags.map(nt => (
              <span
                key={nt.tag.id}
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 500,
                  color: nt.tag.color,
                  border: `1px solid ${nt.tag.color}`,
                  background: `${nt.tag.color}1a` // 10% opacity approx
                }}
              >
                {nt.tag.name}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '12px', color: '#787774', marginTop: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>{authorName}</span>
            {isVerified && <CheckCircle2 style={{ width: '12px', height: '12px', color: '#2383e2' }} />}
          </div>
          <span>·</span>
          <span>{formatFileSize(note.file_size_bytes)}</span>
          <span>·</span>
          <span>{formatRelativeTime(note.created_at)}</span>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {isOwner && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDelete()
            }}
            disabled={isDeleting}
            title="Delete note"
            style={{ 
              padding: '6px', 
              borderRadius: '6px', 
              border: 'none', 
              background: 'transparent', 
              cursor: 'pointer', 
              color: '#787774' 
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#ebeae6'; (e.currentTarget as HTMLElement).style.color = '#eb5757' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#787774' }}
          >
            {isDeleting ? <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '16px', height: '16px' }} />}
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleDownload()
          }}
          disabled={isDownloading}
          title="Download"
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '6px', 
            padding: '6px 12px', 
            background: 'transparent', 
            border: '1px solid #d8d8d5', 
            borderRadius: '6px', 
            fontSize: '13px', 
            fontWeight: 500, 
            color: '#37352f', 
            cursor: 'pointer' 
          }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#ebeae6'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
        >
          {isDownloading ? <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} /> : <Download style={{ width: '14px', height: '14px' }} />}
          <span>Download</span>
        </button>
      </div>
    </div>

    {/* Expanded Panel */}
    {isExpanded && (
      <div style={{
        background: '#f7f7f5',
        borderTop: '1px solid #d8d8d5',
        padding: '16px 16px 16px 56px',
        animation: 'fadeIn 150ms ease-in',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        {note.description && (
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', marginBottom: '6px' }}>
              Description
            </div>
            <div style={{ fontSize: '14px', color: '#37352f', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {note.description}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Download style={{ width: '14px', height: '14px', color: '#787774' }} />
            <span style={{ fontSize: '13px', color: '#787774' }}>Downloads: <span style={{ color: '#37352f' }}>{downloadCount}</span></span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Clock style={{ width: '14px', height: '14px', color: '#787774' }} />
            <span style={{ fontSize: '13px', color: '#787774' }}>
              Uploaded: {new Date(note.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(note.created_at).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDownload()
            }}
            disabled={isDownloading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              background: '#2383e2',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#1a75d1')}
            onMouseLeave={e => (e.currentTarget.style.background = '#2383e2')}
          >
            {isDownloading ? <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} /> : <Download style={{ width: '14px', height: '14px' }} />}
            Download PDF
          </button>
        </div>
      </div>
    )}
    </div>
  )
}
