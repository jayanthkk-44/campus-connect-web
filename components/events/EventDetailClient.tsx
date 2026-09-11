'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Calendar, MapPin, Users, CheckCircle2, Trash2, Loader2, Clock, ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CampusEventWithDetails, Profile } from '@/lib/types'

interface EventDetailClientProps {
  event: CampusEventWithDetails
  attendees: Profile[]
  currentUserId: string
}

export function EventDetailClient({ event, attendees: initialAttendees, currentUserId }: EventDetailClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [isDeleting, setIsDeleting] = useState(false)
  const [isTogglingRsvp, setIsTogglingRsvp] = useState(false)

  // Optimistic UI state
  const [isRsvped, setIsRsvped] = useState(event.is_rsvped || false)
  const [attendees, setAttendees] = useState<Profile[]>(initialAttendees)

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

  const isFull = event.max_attendees !== null && attendees.length >= event.max_attendees

  const monthStr = startDate.toLocaleString('en-US', { month: 'short' })
  const dayStr = startDate.getDate().toString()
  const timeStr = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const endTimeStr = endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const fullDateStr = startDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete event "${event.title}"?`)) return
    
    setIsDeleting(true)
    try {
      const { error } = await supabase.from('events').delete().eq('id', event.id)
      if (error) throw error
      router.push('/events')
      router.refresh()
    } catch (err) {
      console.error('Delete event error:', err)
      alert('Failed to delete event')
      setIsDeleting(false)
    }
  }

  const handleToggleRsvp = async () => {
    if (!isUpcoming || (isFull && !isRsvped)) return
    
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
        setAttendees(prev => prev.filter(a => a.id !== currentUserId))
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
        
        // Fetch current user's profile to optimistically add to the list
        const { data: myProfile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUserId)
          .single()
          
        if (myProfile) {
          setAttendees(prev => [...prev, myProfile])
        }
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-8">
      <Link href="/events" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition-colors group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to events
      </Link>

      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl relative">
        {/* Banner area */}
        <div className="h-32 md:h-48 bg-gradient-to-r from-fuchsia-600/20 to-indigo-600/20 w-full relative">
          {(isOngoing || isPast) && (
            <div className="absolute top-6 right-6">
              {isOngoing && (
                <span className="px-4 py-1.5 bg-emerald-500/90 text-white backdrop-blur-md border border-emerald-400/50 text-xs font-bold uppercase tracking-wider rounded-full shadow-lg">
                  Happening Now
                </span>
              )}
              {isPast && (
                <span className="px-4 py-1.5 bg-neutral-900/90 text-neutral-300 backdrop-blur-md border border-neutral-700/50 text-xs font-bold uppercase tracking-wider rounded-full shadow-lg">
                  Ended
                </span>
              )}
            </div>
          )}
        </div>

        <div className="px-6 md:px-10 pb-10 relative">
          {/* Calendar float */}
          <div className="w-24 h-24 bg-neutral-950 border-2 border-white/10 rounded-2xl flex flex-col items-center justify-center shadow-2xl -mt-12 mb-6 relative z-10 overflow-hidden">
            <div className="w-full bg-fuchsia-600 py-1.5 text-center text-[10px] font-bold text-white uppercase tracking-widest absolute top-0">
              {monthStr}
            </div>
            <div className="text-white text-4xl font-black mt-4">{dayStr}</div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left Col: Details */}
            <div className="lg:col-span-2 space-y-8">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight mb-4">
                  {event.title}
                </h1>
                
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10">
                    {organizer?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={organizer.avatar_url} alt="" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <span className="text-sm text-indigo-300 font-bold">{organizerName.charAt(0)}</span>
                    )}
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500 font-medium mb-0.5">Organized by</div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-white">{organizerName}</span>
                      {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-4">About this event</h3>
                <div className="prose prose-invert prose-sm max-w-none text-neutral-300 whitespace-pre-wrap leading-relaxed">
                  {event.description}
                </div>
              </div>
            </div>

            {/* Right Col: Info Card & RSVP */}
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-neutral-950 border border-white/5 space-y-6">
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-white/5 rounded-lg text-neutral-400 shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white leading-snug">{fullDateStr}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">{timeStr} - {endTimeStr}</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-white/5 rounded-lg text-neutral-400 shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white leading-snug">{event.location}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">Campus Location</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-white/5 rounded-lg text-neutral-400 shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white leading-snug">
                        {attendees.length} {event.max_attendees ? `/ ${event.max_attendees}` : ''} Attendees
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5">
                        {isFull ? 'Event is at capacity' : 'Spots available'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5 space-y-3">
                  {isUpcoming ? (
                    <button
                      onClick={handleToggleRsvp}
                      disabled={isTogglingRsvp || (isFull && !isRsvped)}
                      className={`w-full flex items-center justify-center py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg ${
                        isRsvped 
                          ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700' 
                          : isFull
                            ? 'bg-neutral-900 text-neutral-500 border border-neutral-800 cursor-not-allowed'
                            : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-fuchsia-600/20'
                      }`}
                    >
                      {isTogglingRsvp ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : isRsvped ? (
                        'Cancel RSVP'
                      ) : isFull ? (
                        'Event Full'
                      ) : (
                        'RSVP to Event'
                      )}
                    </button>
                  ) : (
                    <div className="w-full text-center py-3.5 rounded-xl bg-white/5 text-neutral-500 text-sm font-bold border border-white/5">
                      RSVPs Closed
                    </div>
                  )}

                  {isOwner && (
                    <button
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="w-full flex items-center justify-center gap-2 py-3.5 bg-neutral-900 hover:bg-red-500/10 text-neutral-400 hover:text-red-400 rounded-xl border border-neutral-800 hover:border-red-500/30 transition-all font-medium text-sm"
                    >
                      {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      Cancel Event
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attendees List */}
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 shadow-xl">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          Attendees ({attendees.length})
        </h3>
        
        {attendees.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {attendees.map(attendee => (
              <Link 
                key={attendee.id} 
                href={`/profile/${attendee.id}`}
                className="flex flex-col items-center p-4 rounded-2xl bg-neutral-950/50 border border-white/5 hover:bg-neutral-800 transition-colors group"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10 mb-3 overflow-hidden">
                  {attendee.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={attendee.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-indigo-300">
                      {(attendee.full_name || 'A').charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium text-white text-center truncate w-full group-hover:text-indigo-400 transition-colors">
                  {attendee.full_name || 'Anonymous'}
                </span>
                {attendee.branch && (
                  <span className="text-[10px] text-neutral-500 text-center truncate w-full mt-0.5">
                    {attendee.branch}
                  </span>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-2xl">
            <p className="text-neutral-500 text-sm">No one has RSVPed yet.</p>
          </div>
        )}
      </div>

    </div>
  )
}
