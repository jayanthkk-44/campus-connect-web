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

  // Fetch messages — reduced limit from 1000 to 200
  const { data: messages, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url, verified),
      receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url, verified)
    `)
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    console.error('Error fetching conversations:', error)
  }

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
    <div className="mx-auto w-full max-w-2xl bg-white min-h-screen border-x border-[#d8d8d5] flex flex-col relative">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-[#d8d8d5] p-4">
        <h1 className="text-[24px] font-bold text-[#37352f]">
          Messages
        </h1>
      </div>

      {/* Chat List */}
      <div className="flex-1 flex flex-col min-h-0">
        <ChatListClient conversations={conversations} currentUserId={user.id} />
      </div>
    </div>
  )
}
