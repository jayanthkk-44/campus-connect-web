import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CampusEventWithDetails, Profile } from '@/lib/types'
import { EventDetailClient } from '@/components/events/EventDetailClient'
import { ArrowLeft } from 'lucide-react'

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

  const isRsvped = attendees.some(a => a.id === user.id)

  const event: CampusEventWithDetails = {
    ...rawEvent,
    organizer: Array.isArray(rawEvent.organizer) ? rawEvent.organizer[0] || null : rawEvent.organizer || null,
    _count: {
      rsvps: rawEvent.rsvps?.[0]?.count || 0
    },
    is_rsvped: isRsvped
  }

  return (
    <EventDetailClient 
      event={event} 
      attendees={attendees} 
      currentUserId={user.id} 
    />
  )
}
