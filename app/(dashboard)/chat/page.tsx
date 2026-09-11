import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ChatListClient } from '@/components/chat/ChatListClient'

export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // Fetch all messages involving the current user to build the conversation list
  // Note: For a production app at scale, this would be done via a Postgres View or RPC.
  // We fetch a generous limit and process in memory for this implementation.
  const { data: messages, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url, verified),
      receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url, verified)
    `)
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(1000)

  if (error) {
    console.error('Error fetching conversations:', error)
  }

  // Process messages to get unique conversations
  const conversationsMap = new Map<string, any>()

  ;(messages || []).forEach((msg: any) => {
    const isSender = msg.sender_id === user.id
    const otherUserId = isSender ? msg.receiver_id : msg.sender_id
    const otherUser = isSender ? msg.receiver : msg.sender

    if (!conversationsMap.has(otherUserId)) {
      conversationsMap.set(otherUserId, {
        otherUser: Array.isArray(otherUser) ? otherUser[0] : otherUser,
        lastMessage: msg,
        unreadCount: (!isSender && !msg.read) ? 1 : 0
      })
    } else {
      const conv = conversationsMap.get(otherUserId)
      if (!isSender && !msg.read) {
        conv.unreadCount += 1
      }
    }
  })

  const conversations = Array.from(conversationsMap.values())
    .sort((a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime())

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 md:py-8 h-[calc(100vh-4rem)] flex flex-col">
      <div className="mb-6 flex flex-col gap-2 shrink-0">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <span>Messages</span>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
            Real-time
          </span>
        </h1>
      </div>

      <div className="flex-1 min-h-0 bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
        <ChatListClient conversations={conversations} currentUserId={user.id} />
      </div>
    </div>
  )
}
