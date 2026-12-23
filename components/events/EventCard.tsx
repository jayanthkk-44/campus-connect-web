'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MapPin, Users, CheckCircle2, Trash2, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CampusEventWithDetails } from '@/lib/types'

interface EventCardProps {
  event: CampusEventWithDetails
  currentUserId: string
}

export function EventCard({ event, currentUserId }: EventCardProps) {
  const router = useRouter()
  const supabase = createClient()
  const [isDeleting, setIsDeleting] = useState(false)
  const [isTogglingRsvp, setIsTogglingRsvp] = useState(false)

  const [isRsvped, setIsRsvped] = useState(event.is_rsvped || false)
  const [rsvpCount, setRsvpCount] = useState(event._count?.rsvps || 0)

  const isOwner = currentUserId === event.organizer_id
  const organizer = event.organizer
  const organizerName = organizer?.full_name || 'Anonymous'
  const isVerified = organizer?.verified ?? false

  const startDate = new Date(event.start_time)
  const endDate = new Date(event.end_time)
  const now = new Date()
  const isUpcoming = startDate > now
  const isOngoing = now >= startDate && now <= endDate
  const isPast = now > endDate

  const isFull = event.max_attendees !== null && rsvpCount >= event.max_attendees

  const monthStr = startDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
  const dayStr = startDate.getDate().toString()
  const timeStr = `${startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} – ${endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!confirm(`Delete "${event.title}"?`)) return

    setIsDeleting(true)
    try {
      const { error } = await supabase.from('events').delete().eq('id', event.id)
      if (error) throw error
      router.refresh()
    } catch (err) {
      console.error('Delete event error:', err)
      alert('Failed to delete event')
      setIsDeleting(false)
    }
  }

  const handleToggleRsvp = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (isPast || (isFull && !isRsvped)) return

    setIsTogglingRsvp(true)
    try {
      if (isRsvped) {
        const { error } = await supabase.from('event_rsvps').delete().eq('event_id', event.id).eq('user_id', currentUserId)
        if (error) throw error
        setIsRsvped(false)
        setRsvpCount(prev => Math.max(0, prev - 1))
      } else {
        const { error } = await supabase.from('event_rsvps').insert({ event_id: event.id, user_id: currentUserId })
        if (error) throw error
        setIsRsvped(true)
        setRsvpCount(prev => prev + 1)
      }
      router.refresh()
    } catch (err: any) {
      console.error('RSVP error:', err)
      if (err.code !== '23505') {
        alert('Failed to update RSVP status')
      }
    } finally {
      setIsTogglingRsvp(false)
    }
  }

  return (
    <Link href={`/events/${event.id}`} style={{ textDecoration: 'none', display: 'block' }}>
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #d8d8d5',
          background: '#ffffff',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '16px',
          transition: 'background 0.2s'
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f7f7f5'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#ffffff'}
      >
        {/* Date block */}
        <div
          style={{
            width: '56px',
            height: '56px',
            flexShrink: 0,
            textAlign: 'center',
            background: '#f7f7f5',
            border: '1px solid #e9e9e7',
            borderRadius: '6px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 600, color: '#787774', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{monthStr}</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#37352f', lineHeight: 1 }}>{dayStr}</div>
        </div>

        {/* Middle content */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {event.title}
            </h3>
            {isOngoing && (
              <span style={{ background: '#0f7b6c26', color: '#0f7b6c', border: '1px solid #0f7b6c4d', fontSize: '11px', fontWeight: 600, padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.05em', borderRadius: '999px', display: 'inline-block' }}>
                Live
              </span>
            )}
          </div>
          <div style={{ fontSize: '13px', color: '#787774' }}>
            {timeStr}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#787774', marginTop: '2px' }}>
            <MapPin style={{ width: '14px', height: '14px' }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{event.location}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#787774' }}>
            <Users style={{ width: '14px', height: '14px' }} />
            <span>{rsvpCount} {event.max_attendees ? `/ ${event.max_attendees}` : ''} attending</span>
          </div>
        </div>

        {/* Right content: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0, marginLeft: '8px' }}>
          {!isPast ? (
            <button
              onClick={handleToggleRsvp}
              disabled={isTogglingRsvp || (isFull && !isRsvped)}
              style={{
                padding: '6px 14px',
                fontSize: '13px',
                fontWeight: 600,
                border: isRsvped ? '1px solid #d8d8d5' : 'none',
                background: isRsvped ? '#ffffff' : (isFull ? '#f7f7f5' : '#2383e2'),
                color: isRsvped ? '#37352f' : (isFull ? '#9b9a97' : '#ffffff'),
                borderRadius: '6px',
                cursor: (isFull && !isRsvped) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={e => {
                if (!isFull || isRsvped) {
                  e.currentTarget.style.background = isRsvped ? '#f7f7f5' : '#1a75d1'
                }
              }}
              onMouseLeave={e => {
                if (!isFull || isRsvped) {
                  e.currentTarget.style.background = isRsvped ? '#ffffff' : '#2383e2'
                }
              }}
            >
              {isTogglingRsvp ? <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} /> :
                isRsvped ? 'Cancel RSVP' : isFull ? 'RSVP Closed' : 'RSVP'}
            </button>
          ) : (
            <span style={{ fontSize: '13px', color: '#9b9a97' }}>RSVP Closed</span>
          )}

          {isOwner && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete Event"
              style={{ padding: '6px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#787774' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#eb5757'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#787774'}
            >
              {isDeleting ? <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '16px', height: '16px' }} />}
            </button>
          )}
        </div>
      </div>
    </Link>
  )
}
