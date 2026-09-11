'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Calendar, MapPin, Users, CheckCircle2, Trash2, Loader2, Clock } from 'lucide-react'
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

  // Local state for optimistic UI updates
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

  // Format dates beautifully
  const monthStr = startDate.toLocaleString('en-US', { month: 'short' })
  const dayStr = startDate.getDate().toString()
  const timeStr = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const endTimeStr = endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!confirm(`Are you sure you want to delete event "${event.title}"?`)) return
    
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
    if (!isUpcoming || (isFull && !isRsvped)) return // Prevent action if not allowed
    
    setIsTogglingRsvp(true)
    try {
      if (isRsvped) {
        // Cancel RSVP
        const { error } = await supabase
          .from('event_rsvps')
          .delete()
          .eq('event_id', event.id)
          .eq('user_id', currentUserId)
        
        if (error) throw error
        setIsRsvped(false)
        setRsvpCount(prev => Math.max(0, prev - 1))
      } else {
        // RSVP
        const { error } = await supabase
          .from('event_rsvps')
          .insert({
            event_id: event.id,
            user_id: currentUserId
          })
        
        if (error) throw error
        setIsRsvped(true)
        setRsvpCount(prev => prev + 1)
      }
      router.refresh()
    } catch (err: any) {
      console.error('RSVP error:', err)
      // Ignore unique violation if user double clicked
      if (err.code !== '23505') {
        alert('Failed to update RSVP status')
      }
    } finally {
      setIsTogglingRsvp(false)
    }
  }

  return (
    <Link href={`/events/${event.id}`} className="group block h-full">
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl hover:border-white/20 hover:bg-neutral-900/60 transition-all flex flex-col h-full relative">
        
        {/* Status badges */}
        <div className="absolute top-5 right-5 flex gap-2 z-10 pointer-events-none">
          {isOngoing && (
            <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider rounded">
              Happening Now
            </span>
          )}
          {isPast && (
            <span className="px-2 py-1 bg-neutral-500/10 text-neutral-400 border border-neutral-500/20 text-[10px] font-bold uppercase tracking-wider rounded">
              Ended
            </span>
          )}
        </div>

        <div className="flex gap-4">
          {/* Calendar Date Block */}
          <div className="w-16 h-16 bg-neutral-950 border border-white/5 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-inner group-hover:border-fuchsia-500/30 group-hover:bg-fuchsia-500/5 transition-colors">
            <span className="text-fuchsia-400 text-xs font-bold uppercase tracking-widest">{monthStr}</span>
            <span className="text-white text-2xl font-black leading-none mt-0.5">{dayStr}</span>
          </div>

          <div className="flex-1 min-w-0 pr-16">
            <h3 className="font-bold text-lg text-white leading-tight mb-2 group-hover:text-fuchsia-400 transition-colors line-clamp-2">
              {event.title}
            </h3>
            
            <div className="space-y-1.5 mb-4">
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{timeStr} - {endTimeStr}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{event.location}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {rsvpCount} {event.max_attendees ? `/ ${event.max_attendees} attendees` : 'attendees'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Organizer info */}
        <div className="flex items-center gap-2 mt-auto pt-4 border-t border-white/5 mb-4">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10">
            {organizer?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={organizer.avatar_url} alt="" className="w-full h-full object-cover rounded-md" />
            ) : (
              <span className="text-[10px] text-indigo-300 font-bold">{organizerName.charAt(0)}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-medium text-neutral-300 truncate">By {organizerName}</span>
            {isVerified && <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />}
          </div>
        </div>

        {/* Actions (Stop propagation so we don't trigger the Link) */}
        <div className="flex items-center gap-2">
          {/* RSVP Button */}
          {isUpcoming ? (
            <button
              onClick={handleToggleRsvp}
              disabled={isTogglingRsvp || (isFull && !isRsvped)}
              className={`flex-1 flex items-center justify-center py-2 rounded-lg text-sm font-semibold transition-all shadow-lg ${
                isRsvped 
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700' 
                  : isFull
                    ? 'bg-neutral-900 text-neutral-500 border border-neutral-800 cursor-not-allowed'
                    : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-fuchsia-600/20'
              }`}
            >
              {isTogglingRsvp ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isRsvped ? (
                'Cancel RSVP'
              ) : isFull ? (
                'Event Full'
              ) : (
                'RSVP Now'
              )}
            </button>
          ) : (
            <div className="flex-1 text-center py-2 rounded-lg bg-white/5 text-neutral-500 text-sm font-medium border border-white/5">
              RSVP Closed
            </div>
          )}

          {/* Delete Button for Owner */}
          {isOwner && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-2 bg-neutral-900/80 hover:bg-red-500 text-neutral-400 hover:text-white rounded-lg border border-neutral-800 transition-all shadow-lg"
              title="Delete Event"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          )}
        </div>
        
      </div>
    </Link>
  )
}
