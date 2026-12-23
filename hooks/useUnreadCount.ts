'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useUnreadCount(currentUserId: string | null) {
  const [count, setCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    if (!currentUserId) return

    // Initial fetch
    const fetchCount = async () => {
      const { count: c } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', currentUserId)
        .eq('read', false)
      setCount(c ?? 0)
    }
    fetchCount()

    // Realtime subscription
    const channel = supabase
      .channel('unread-messages-' + currentUserId)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `receiver_id=eq.${currentUserId}` },
        () => { fetchCount() }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [currentUserId, supabase])

  return count
}
