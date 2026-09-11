'use client'

import React, { useState, useMemo } from 'react'
import { Search, FolderOpen, BookOpen, Plus } from 'lucide-react'
import { AcademicNoteWithAuthor } from '@/lib/types'
import { NoteCard } from './NoteCard'
import { UploadNoteModal } from './UploadNoteModal'

interface NotesClientProps {
  initialNotes: AcademicNoteWithAuthor[]
  currentUserId: string
}

export function NotesClient({ initialNotes, currentUserId }: NotesClientProps) {
  const [notes, setNotes] = useState<AcademicNoteWithAuthor[]>(initialNotes)
  const [searchQuery, setSearchQuery] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Filter notes based on search query
  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      const q = searchQuery.toLowerCase()
      return (
        note.title.toLowerCase().includes(q) ||
        note.subject.toLowerCase().includes(q) ||
        note.course.toLowerCase().includes(q) ||
        (note.description && note.description.toLowerCase().includes(q))
      )
    })
  }, [notes, searchQuery])

  // Group filtered notes by subject
  const groupedNotes = useMemo(() => {
    const groups: Record<string, AcademicNoteWithAuthor[]> = {}
    filteredNotes.forEach(note => {
      const subject = note.subject
      if (!groups[subject]) {
        groups[subject] = []
      }
      groups[subject].push(note)
    })
    return groups
  }, [filteredNotes])

  const handleDeleteSuccess = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  // Handle empty state across the entire module
  if (notes.length === 0 && !searchQuery) {
    return (
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            Upload Resource
          </button>
        </div>

        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-lg">
            <BookOpen className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-xl font-bold text-white">No resources yet</h3>
            <p className="text-neutral-400 text-sm mt-2 leading-relaxed">
              The academic repository is currently empty. Be the first to share your notes, study guides, or previous year question papers to help your peers!
            </p>
            <div className="mt-6">
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                Upload First Resource
              </button>
            </div>
          </div>
        </div>

        <UploadNoteModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          userId={currentUserId}
        />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Search & Actions Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-xl">
        
        {/* Search */}
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-neutral-500" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, course, or subject..."
            className="block w-full pl-10 pr-3 py-2.5 border border-white/10 rounded-xl leading-5 bg-neutral-950 text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors sm:text-sm"
          />
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all shrink-0 w-full md:w-auto justify-center"
        >
          <Plus className="w-4 h-4" />
          Upload Resource
        </button>
      </div>

      {/* Grouped Notes View */}
      {Object.keys(groupedNotes).length > 0 ? (
        <div className="space-y-8">
          {Object.entries(groupedNotes)
            .sort(([subjectA], [subjectB]) => subjectA.localeCompare(subjectB))
            .map(([subject, subjectNotes]) => (
            <div key={subject} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                <FolderOpen className="w-5 h-5 text-indigo-400" />
                <h2 className="text-xl font-bold text-white uppercase tracking-wider">{subject}</h2>
                <span className="ml-2 px-2 py-0.5 bg-white/10 rounded-md text-xs font-semibold text-neutral-300">
                  {subjectNotes.length}
                </span>
              </div>
              
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-2">
                {subjectNotes.map(note => (
                  <NoteCard 
                    key={note.id} 
                    note={note} 
                    currentUserId={currentUserId}
                    onDeleteSuccess={handleDeleteSuccess}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-400 shadow-lg mb-4">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-white">No matches found</h3>
          <p className="text-neutral-400 text-sm mt-1">
            We couldn&apos;t find any notes matching &quot;{searchQuery}&quot;.
          </p>
        </div>
      )}

      <UploadNoteModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        userId={currentUserId}
      />
    </div>
  )
}
