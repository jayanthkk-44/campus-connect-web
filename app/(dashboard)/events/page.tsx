import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CampusEventWithDetails } from '@/lib/types'
import { EventsClient } from '@/components/events/EventsClient'

export const dynamic = 'force-dynamic'

export default async function EventsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  let events: CampusEventWithDetails[] = []
  
  try {
    // Fetch events with organizer profiles and RSVP counts
    const { data: rawEvents, error: eventsError } = await supabase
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
      .order('start_time', { ascending: true })

    if (eventsError) throw eventsError

    // Fetch current user's RSVPs to determine is_rsvped
    const { data: userRsvps, error: rsvpsError } = await supabase
      .from('event_rsvps')
      .select('event_id')
      .eq('user_id', user.id)

    if (rsvpsError) throw rsvpsError

    const userRsvpedEventIds = new Set(userRsvps?.map(r => r.event_id) || [])

    // Map and assemble the final data structure
    events = (rawEvents || []).map((e: any) => ({
      ...e,
      organizer: Array.isArray(e.organizer) ? e.organizer[0] || null : e.organizer || null,
      _count: {
        rsvps: e.rsvps?.[0]?.count || 0
      },
      is_rsvped: userRsvpedEventIds.has(e.id)
    }))

  } catch (err) {
    console.error('Error loading events:', err)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Top Banner / Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <span>Campus Events</span>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 rounded-full">
            Discover
          </span>
        </h1>
        <p className="text-neutral-400 text-sm mt-0.5 max-w-2xl leading-relaxed">
          Discover, host, and RSVP to campus events, club activities, and workshops happening around VIT.
        </p>
      </div>

      <EventsClient initialEvents={events} currentUserId={user.id} />
    </div>
  )
}
