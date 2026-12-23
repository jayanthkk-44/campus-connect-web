'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { Search, BookOpen, Plus, X } from 'lucide-react'
import { AcademicNoteWithAuthor, Tag } from '@/lib/types'
import { NoteCard } from './NoteCard'
import { UploadNoteModal } from './UploadNoteModal'
import { createClient } from '@/lib/supabase/client'

interface NotesClientProps {
  initialNotes: AcademicNoteWithAuthor[]
  currentUserId: string
}

export function NotesClient({ initialNotes, currentUserId }: NotesClientProps) {
  const supabase = createClient()
  const [notes, setNotes] = useState<AcademicNoteWithAuthor[]>(initialNotes)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSemester, setSelectedSemester] = useState('All')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [availableTags, setAvailableTags] = useState<Tag[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  React.useEffect(() => {
  setNotes(initialNotes)
}, [initialNotes])
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('tags').select('*').order('name').then(({ data }) => {
      if (data) setAvailableTags(data)
    })
  }, [supabase])

  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      const q = searchQuery.toLowerCase()
      const matchesSearch = (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        note.course.toLowerCase().includes(q) ||
        (note.description && note.description.toLowerCase().includes(q))
      )
      const matchesSemester = selectedSemester === 'All' || note.semester === selectedSemester
      
      const matchesTags = selectedTagIds.length === 0 || selectedTagIds.every(id => 
        note.note_tags?.some(nt => nt.tag.id === id)
      )

      return matchesSearch && matchesSemester && matchesTags
    })
  }, [notes, searchQuery, selectedSemester, selectedTagIds])

  const handleDeleteSuccess = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  if (notes.length === 0 && !searchQuery) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'var(--notion-blue)', color: '#fff', fontWeight: 500, fontSize: '14px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            <Plus style={{ width: '15px', height: '15px' }} />
            Upload Resource
          </button>
        </div>

        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <BookOpen style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>No resources yet</h3>
          <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', maxWidth: '400px', margin: '0 auto 16px' }}>
            Share notes, study guides, or previous year question papers with your campus.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ padding: '6px 12px', background: 'var(--notion-blue)', color: '#fff', fontWeight: 500, fontSize: '14px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            Upload First Resource
          </button>
        </div>

        <UploadNoteModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} userId={currentUserId} />
      </div>
    )
  }

  return (
    <div>
      {/* Search & Actions Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Styled Search Bar */}
          <div style={{ position: 'relative', flex: 1 }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: '#787774' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search notes by title, course, or subject"
              style={{
                width: '100%',
                padding: '8px 32px 8px 36px',
                border: '1px solid #d8d8d5',
                borderRadius: '6px',
                fontSize: '14px',
                color: '#37352f',
                background: '#fff',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = '#2383e2')}
              onBlur={e => (e.currentTarget.style.borderColor = '#d8d8d5')}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', padding: '4px', background: 'transparent', border: 'none', cursor: 'pointer', color: '#787774', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%'
                }}
                onMouseEnter={e => (e.currentTarget.style.color = '#37352f')}
                onMouseLeave={e => (e.currentTarget.style.color = '#787774')}
              >
                <X style={{ width: '14px', height: '14px' }} />
              </button>
            )}
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#2383e2', color: '#fff', fontWeight: 600, fontSize: '14px', border: 'none', borderRadius: '6px', cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#1a75d1')}
            onMouseLeave={e => (e.currentTarget.style.background = '#2383e2')}
          >
            <Plus style={{ width: '16px', height: '16px' }} />
            Upload Resource
          </button>
        </div>

        {/* Semester Filter Tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', borderBottom: '1px solid #d8d8d5', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {['All', '1', '2', '3', '4', '5', '6', '7', '8'].map(sem => (
            <button
              key={sem}
              onClick={() => setSelectedSemester(sem)}
              style={{
                padding: '8px 4px',
                background: 'transparent',
                border: 'none',
                borderBottom: selectedSemester === sem ? '2px solid #37352f' : '2px solid transparent',
                color: selectedSemester === sem ? '#37352f' : '#787774',
                fontWeight: selectedSemester === sem ? 600 : 400,
                fontSize: '14px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'color 0.2s'
              }}
              onMouseEnter={e => { if (selectedSemester !== sem) e.currentTarget.style.color = '#37352f' }}
              onMouseLeave={e => { if (selectedSemester !== sem) e.currentTarget.style.color = '#787774' }}
            >
              {sem === 'All' ? 'All' : `Semester ${sem}`}
            </button>
          ))}
        </div>

        {/* Tag Chips */}
        {availableTags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {availableTags.map(tag => {
              const isSelected = selectedTagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  onClick={() => setSelectedTagIds(prev => isSelected ? prev.filter(id => id !== tag.id) : [...prev, tag.id])}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    border: isSelected ? `1px solid ${tag.color}` : '1px solid #d8d8d5',
                    background: isSelected ? `${tag.color}26` : 'transparent',
                    color: isSelected ? tag.color : '#787774',
                    transition: 'all 0.2s'
                  }}
                >
                  {tag.name}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Flat Notes List View */}
      {filteredNotes.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredNotes.map(note => (
            <NoteCard
              key={note.id}
              note={note}
              currentUserId={currentUserId}
              onDeleteSuccess={handleDeleteSuccess}
              isExpanded={expandedNoteId === note.id}
              onToggleExpand={() => setExpandedNoteId(prev => prev === note.id ? null : note.id)}
            />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '64px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Search style={{ width: '32px', height: '32px', color: '#9b9a97', marginBottom: '16px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#37352f', margin: '0 0 6px' }}>No notes match your filters</h3>
          <button
            onClick={() => {
              setSearchQuery('')
              setSelectedSemester('All')
              setSelectedTagIds([])
            }}
            style={{ marginTop: '16px', padding: '6px 12px', background: 'transparent', border: '1px solid #d8d8d5', borderRadius: '6px', fontSize: '13px', fontWeight: 500, color: '#37352f', cursor: 'pointer' }}
            onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f5')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            Clear filters
          </button>
        </div>
      )}

      <UploadNoteModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} userId={currentUserId} />
    </div>
  )
}
