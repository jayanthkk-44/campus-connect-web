import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CampusEventWithDetails, Profile } from '@/lib/types'
import { EventActions } from '@/components/events/EventActions'
import { ArrowLeft, Calendar, MapPin, Users, CheckCircle2 } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface EventDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const resolvedParams = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // 1. Fetch single event with organizer and RSVP count
  const { data: rawEvent, error: eventError } = await supabase
    .from('events')
    .select(`
      *,
      organizer:profiles!events_organizer_id_fkey (
        id,
        full_name,
        avatar_url,
        verified
      ),
      rsvps:event_rsvps (count)
    `)
    .eq('id', resolvedParams.id)
    .single()

  if (eventError || !rawEvent) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Event Not Found</h2>
        <p className="text-neutral-400 mb-6">The event you are looking for does not exist or has been cancelled.</p>
        <Link href="/events" className="text-indigo-400 hover:text-indigo-300 font-medium">
          ← Back to Events
        </Link>
      </div>
    )
  }

  // 2. Fetch attendee profiles for this event
  const { data: rawRsvps, error: attendeesError } = await supabase
    .from('event_rsvps')
    .select(`
      user_id,
      profiles:user_id (*)
    `)
    .eq('event_id', resolvedParams.id)

  if (attendeesError) {
    console.error('Error fetching attendees:', attendeesError)
  }

  const attendees: Profile[] = (rawRsvps || [])
    .map((rsvp: any) => Array.isArray(rsvp.profiles) ? rsvp.profiles[0] : rsvp.profiles)
    .filter(Boolean)

  const hasRSVPed = attendees.some(a => a.id === user.id)

  const event: CampusEventWithDetails = {
    ...rawEvent,
    organizer: Array.isArray(rawEvent.organizer) ? rawEvent.organizer[0] || null : rawEvent.organizer || null,
    _count: {
      rsvps: rawEvent.rsvps?.[0]?.count || 0
    },
    is_rsvped: hasRSVPed
  }

  const isOwner = user.id === event.organizer_id
  const organizer = event.organizer
  const organizerName = organizer?.full_name || 'Anonymous'
  const isVerified = organizer?.verified ?? false

  const startDate = new Date(event.start_time)
  const endDate = new Date(event.end_time)
  const now = new Date()
  
  const isOngoing = now >= startDate && now <= endDate
  const isPast = now > endDate
  const isFull = event.max_attendees !== null && attendees.length >= event.max_attendees

  const monthStr = startDate.toLocaleString('en-US', { month: 'short' })
  const dayStr = startDate.getDate().toString()
  const timeStr = startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const endTimeStr = endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const fullDateStr = startDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div style={{ background: '#ebeae6', minHeight: '100vh' }}>
      <div style={{ maxWidth: '768px', margin: '0 auto', padding: '32px 16px' }}>
        <Link href="/events" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: '#787774', marginBottom: '16px', textDecoration: 'none' }}>
          <ArrowLeft style={{ width: '16px', height: '16px' }} />
          Back to Events
        </Link>

        {/* Main Card */}
        <div style={{ background: '#ffffff', border: '1px solid #d8d8d5', borderRadius: '12px', padding: '32px', marginBottom: '24px' }}>
          
          {/* Header Row */}
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', marginBottom: '24px' }}>
            {/* Date Block */}
            <div style={{ width: '64px', height: '64px', background: '#f7f7f5', border: '1px solid #e9e9e7', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', fontWeight: 600 }}>
                {monthStr}
              </div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#37352f', lineHeight: 1 }}>
                {dayStr}
              </div>
            </div>

            {/* Title Column */}
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#37352f', lineHeight: 1.2, margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                {event.title}
                {isOngoing && (
                  <span style={{ background: '#0f7b6c26', color: '#0f7b6c', border: '1px solid #0f7b6c4d', fontSize: '11px', fontWeight: 600, padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.05em', borderRadius: '999px', display: 'inline-block' }}>
                    Live
                  </span>
                )}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#787774' }}>
                <span>Organized by</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {organizer?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={organizer.avatar_url} alt="" style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#ebeae6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 600, color: '#787774' }}>
                      {organizerName.charAt(0)}
                    </div>
                  )}
                  <span style={{ color: '#37352f', fontWeight: 500 }}>{organizerName}</span>
                  {isVerified && <CheckCircle2 style={{ width: '14px', height: '14px', color: '#2383e2' }} />}
                </div>
              </div>
            </div>
          </div>

          {/* About this event */}
          {event.description && (
            <div style={{ marginTop: '24px' }}>
              <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', marginBottom: '8px', fontWeight: 600 }}>
                About this event
              </div>
              <div style={{ fontSize: '15px', color: '#37352f', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {event.description}
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid #e9e9e7', margin: '24px 0' }} />

          {/* Info Card */}
          <div style={{ background: '#f7f7f5', border: '1px solid #e9e9e7', borderRadius: '8px', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <Calendar style={{ width: '18px', height: '18px', color: '#787774', marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '14px', color: '#37352f', fontWeight: 500 }}>{fullDateStr}</div>
                <div style={{ fontSize: '13px', color: '#787774', marginTop: '2px' }}>{timeStr} – {endTimeStr}</div>
              </div>
            </div>
            
            <div style={{ borderTop: '1px solid #e9e9e7', margin: '12px 0' }} />
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <MapPin style={{ width: '18px', height: '18px', color: '#787774', marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '14px', color: '#37352f', fontWeight: 500 }}>{event.location}</div>
                <div style={{ fontSize: '13px', color: '#787774', marginTop: '2px' }}>Campus Location</div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #e9e9e7', margin: '12px 0' }} />
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <Users style={{ width: '18px', height: '18px', color: '#787774', marginTop: '2px' }} />
              <div>
                <div style={{ fontSize: '14px', color: '#37352f', fontWeight: 500 }}>
                  {attendees.length} {event.max_attendees ? `/ ${event.max_attendees}` : ''} Attendees
                </div>
                <div style={{ fontSize: '13px', color: '#787774', marginTop: '2px' }}>
                  {isFull ? 'Event is at capacity' : 'Spots available'}
                </div>
              </div>
            </div>
          </div>

          <EventActions 
            eventId={event.id}
            isOwner={isOwner}
            hasRSVPed={hasRSVPed}
            isFull={isFull}
            isPast={isPast}
          />
        </div>

        {/* Attendees Section */}
        <div style={{ background: '#ffffff', border: '1px solid #d8d8d5', borderRadius: '12px', padding: '32px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#37352f', margin: '0 0 16px 0' }}>
            Attendees ({attendees.length})
          </h2>
          
          {attendees.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
              {attendees.map(attendee => (
                <Link
                  key={attendee.id}
                  href={`/profile/${attendee.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: '1px solid #e9e9e7',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    color: '#37352f'
                  }}
                >
                  {attendee.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={attendee.avatar_url} alt="" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#ebeae6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600, color: '#787774' }}>
                      {(attendee.full_name || 'A').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '14px', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {attendee.full_name || 'Anonymous'}
                    </div>
                    {attendee.branch && (
                      <div style={{ fontSize: '12px', color: '#787774', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                        {attendee.branch}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0' }}>
              <Users style={{ width: '40px', height: '40px', color: '#9b9a97', margin: '0 auto 12px' }} />
              <div style={{ fontSize: '14px', color: '#787774' }}>No one has RSVPed yet</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
