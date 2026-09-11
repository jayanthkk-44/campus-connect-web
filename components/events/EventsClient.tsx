'use client'

import React, { useState, useMemo } from 'react'
import { Calendar as CalendarIcon, Plus } from 'lucide-react'
import { CampusEventWithDetails } from '@/lib/types'
import { EventCard } from './EventCard'
import { CreateEventModal } from './CreateEventModal'

interface EventsClientProps {
  initialEvents: CampusEventWithDetails[]
  currentUserId: string
}

type FilterTab = 'Upcoming' | 'Past' | 'All'

export function EventsClient({ initialEvents, currentUserId }: EventsClientProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('Upcoming')
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Sort events chronologically (closest upcoming first, or newest past first)
  const sortedEvents = useMemo(() => {
    return [...initialEvents].sort((a, b) => {
      return new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    })
  }, [initialEvents])

  const filteredEvents = useMemo(() => {
    const now = new Date()
    return sortedEvents.filter(event => {
      const isPast = new Date(event.end_time) < now
      if (activeTab === 'Upcoming') return !isPast
      if (activeTab === 'Past') return isPast
      return true
    })
  }, [sortedEvents, activeTab])

  // Handle empty state across the entire module
  if (initialEvents.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-xl font-semibold shadow-lg shadow-fuchsia-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            Host Event
          </button>
        </div>

        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center text-fuchsia-400 shadow-lg">
            <CalendarIcon className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-xl font-bold text-white">No campus events yet</h3>
            <p className="text-neutral-400 text-sm mt-2 leading-relaxed">
              There are no events scheduled at the moment. Be the first to organize a study group, workshop, or club meeting!
            </p>
            <div className="mt-6">
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-xl font-semibold shadow-lg shadow-fuchsia-600/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                Host the First Event
              </button>
            </div>
          </div>
        </div>

        <CreateEventModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          userId={currentUserId}
        />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Top Bar: Tabs & Create Action */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-xl">
        
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-neutral-950 border border-white/10 rounded-xl w-full md:w-auto">
          {(['Upcoming', 'Past', 'All'] as FilterTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === tab 
                  ? 'bg-white/10 text-white' 
                  : 'text-neutral-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white rounded-xl font-semibold shadow-lg shadow-fuchsia-600/20 transition-all shrink-0 w-full md:w-auto"
        >
          <Plus className="w-4 h-4" />
          Host Event
        </button>
      </div>

      {/* Events Grid */}
      {filteredEvents.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map(event => (
            <EventCard 
              key={event.id} 
              event={event} 
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-400 shadow-lg mb-4">
            <CalendarIcon className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-white">No {activeTab.toLowerCase()} events</h3>
          <p className="text-neutral-400 text-sm mt-1">
            Check back later or host one yourself.
          </p>
        </div>
      )}

      <CreateEventModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        userId={currentUserId}
      />
    </div>
  )
}
