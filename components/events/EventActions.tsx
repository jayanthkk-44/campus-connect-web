'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Loader2, Trash2 } from 'lucide-react'

interface EventActionsProps {
  eventId: string
  isOwner: boolean
  hasRSVPed: boolean
  isFull: boolean
  isPast: boolean
}

export function EventActions({ eventId, isOwner, hasRSVPed, isFull, isPast }: EventActionsProps) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleRSVP = async () => {
    if (isPast || (isFull && !hasRSVPed)) return
    setLoading(true)
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    try {
      if (hasRSVPed) {
        // Cancel RSVP
        const { error } = await supabase
          .from('event_rsvps')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', user.id)
        
        if (error) throw error
      } else {
        // Create RSVP
        const { error } = await supabase
          .from('event_rsvps')
          .insert({ event_id: eventId, user_id: user.id })
        
        if (error) {
          if (error.code === '23505') {
            alert('You have already RSVPed')
          } else {
            throw error
          }
        }
      }
      router.refresh()
    } catch (error) {
      console.error(error)
      alert('Failed to update RSVP')
    } finally {
      setLoading(false)
    }
  }

  const handleCancelEvent = async () => {
    if (!window.confirm('Cancel this event? This cannot be undone.')) return
    setIsDeleting(true)
    
    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId)
      
      if (error) throw error
      
      router.push('/events')
      router.refresh()
    } catch (error) {
      console.error(error)
      alert('Failed to cancel event')
      setIsDeleting(false)
    }
  }

  const getButtonStyle = () => {
    if (hasRSVPed) {
      return {
        background: '#ffffff',
        color: '#37352f',
        border: '1px solid #d8d8d5'
      }
    }
    if (isFull) {
      return {
        background: '#f7f7f5',
        color: '#9b9a97',
        border: '1px solid #e9e9e7'
      }
    }
    return {
      background: '#2383e2',
      color: '#ffffff',
      border: 'none'
    }
  }

  const isRsvpDisabled = loading || isPast || (isFull && !hasRSVPed)

  return (
    <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {!isPast ? (
        <button
          onClick={handleRSVP}
          disabled={isRsvpDisabled}
          style={{
            width: '100%',
            padding: '10px 24px',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '15px',
            cursor: isRsvpDisabled ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'background 0.2s',
            ...getButtonStyle()
          }}
          onMouseEnter={e => {
            if (!isRsvpDisabled) {
              e.currentTarget.style.background = hasRSVPed ? '#f7f7f5' : '#1a75d1'
            }
          }}
          onMouseLeave={e => {
            if (!isRsvpDisabled) {
              e.currentTarget.style.background = hasRSVPed ? '#ffffff' : '#2383e2'
            }
          }}
        >
          {loading && <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />}
          {hasRSVPed ? 'Cancel RSVP' : (isFull ? 'Event Full' : 'RSVP')}
        </button>
      ) : (
        <button
          disabled
          style={{
            width: '100%',
            padding: '10px 24px',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '15px',
            border: '1px solid #e9e9e7',
            background: '#f7f7f5',
            color: '#9b9a97',
            cursor: 'not-allowed'
          }}
        >
          Event Ended
        </button>
      )}

      {isOwner && (
        <button
          onClick={handleCancelEvent}
          disabled={isDeleting}
          style={{
            width: '100%',
            padding: '8px',
            background: 'transparent',
            border: 'none',
            color: '#eb5757',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
          onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
        >
          {isDeleting && <Loader2 style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }} />}
          Cancel Event
        </button>
      )}
    </div>
  )
}
