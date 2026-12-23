import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ChatThreadClient } from '@/components/chat/ChatThreadClient'

export const dynamic = 'force-dynamic'

interface ChatThreadPageProps {
  params: Promise<{
    userId: string
  }>
}

export default async function ChatThreadPage({ params }: ChatThreadPageProps) {
  const resolvedParams = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // Prevent chatting with oneself
  if (user.id === resolvedParams.userId) {
    redirect('/chat')
  }

  // Fetch the other user's profile
  const { data: otherUser, error: userError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', resolvedParams.userId)
    .single()

  if (userError || !otherUser) {
    redirect('/chat') // User doesn't exist
  }

  // Fetch past messages between current user and this user
  const { data: messages, error: messagesError } = await supabase
    .from('messages')
    .select('*')
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${resolvedParams.userId}),and(sender_id.eq.${resolvedParams.userId},receiver_id.eq.${user.id})`)
    .order('created_at', { ascending: true }) // Oldest first for chat thread

  if (messagesError) {
    console.error('Error fetching messages:', messagesError)
  }

  return (
    <div className="bg-[#ebeae6] min-h-screen">
      <div className="mx-auto w-full max-w-[768px] bg-[#ffffff] min-h-screen border-x border-[#d8d8d5] flex flex-col relative">
        <ChatThreadClient 
          initialMessages={messages || []} 
          currentUserId={user.id} 
          otherUser={otherUser}
        />
      </div>
    </div>
  )
}
