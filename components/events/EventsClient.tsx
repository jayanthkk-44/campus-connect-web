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

  if (initialEvents.length === 0) {
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'var(--notion-blue)', color: '#fff', fontWeight: 500, fontSize: '14px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            <Plus style={{ width: '15px', height: '15px' }} />
            Host Event
          </button>
        </div>

        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <CalendarIcon style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>No events yet</h3>
          <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', maxWidth: '400px', margin: '0 auto 16px' }}>
            Organize a study group, workshop, or club meeting.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ padding: '6px 12px', background: 'var(--notion-blue)', color: '#fff', fontWeight: 500, fontSize: '14px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
          >
            Host the First Event
          </button>
        </div>

        <CreateEventModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} userId={currentUserId} />
      </div>
    )
  }

  return (
    <>
      {/* Sticky Header */}
      <div style={{ position: 'sticky', top: 0, background: '#ffffff', zIndex: 10, borderBottom: '1px solid #d8d8d5', padding: '16px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#37352f', margin: '0 0 4px 0' }}>Events</h1>
          <p style={{ fontSize: '14px', color: '#787774', margin: 0 }}>Events happening around campus</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '8px 16px', background: '#2383e2', color: '#ffffff',
            fontWeight: 600, fontSize: '14px', border: 'none', borderRadius: '6px',
            cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1a75d1'}
          onMouseLeave={e => e.currentTarget.style.background = '#2383e2'}
        >
          <Plus style={{ width: '16px', height: '16px' }} />
          Host Event
        </button>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: '1px solid #d8d8d5', padding: '0 16px', display: 'flex', gap: '20px' }}>
        {(['Upcoming', 'Past', 'All'] as FilterTab[]).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 4px',
              fontSize: '14px',
              fontWeight: activeTab === tab ? 600 : 400,
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #37352f' : '2px solid transparent',
              color: activeTab === tab ? '#37352f' : '#787774',
              cursor: 'pointer',
              marginBottom: '-1px',
              transition: 'color 0.2s'
            }}
            onMouseEnter={e => { if (activeTab !== tab) e.currentTarget.style.color = '#37352f' }}
            onMouseLeave={e => { if (activeTab !== tab) e.currentTarget.style.color = '#787774' }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Events List */}
      {filteredEvents.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredEvents.map(event => (
            <EventCard
              key={event.id}
              event={event}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '64px 0', marginTop: '8px' }}>
          <CalendarIcon style={{ width: '32px', height: '32px', color: '#9b9a97', marginBottom: '12px', display: 'inline-block' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#37352f', margin: '0 0 6px' }}>No {activeTab.toLowerCase()} events</h3>
          <p style={{ fontSize: '14px', color: '#787774', margin: 0 }}>
            Check back later or host one yourself.
          </p>
        </div>
      )}

      <CreateEventModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} userId={currentUserId} />
    </>
  )
}
