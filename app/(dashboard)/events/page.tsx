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

    const { data: userRsvps, error: rsvpsError } = await supabase
      .from('event_rsvps')
      .select('event_id')
      .eq('user_id', user.id)

    if (rsvpsError) throw rsvpsError

    const userRsvpedEventIds = new Set(userRsvps?.map(r => r.event_id) || [])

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
    <div style={{ background: '#ebeae6', minHeight: '100vh' }}>
      <div style={{ maxWidth: '768px', margin: '0 auto', background: '#ffffff', minHeight: '100vh', borderLeft: '1px solid #d8d8d5', borderRight: '1px solid #d8d8d5', display: 'flex', flexDirection: 'column' }}>
        <EventsClient initialEvents={events} currentUserId={user.id} />
      </div>
    </div>
  )
}
