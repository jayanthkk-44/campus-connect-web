'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Send, CheckCircle2, ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Message, Profile } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface ChatThreadClientProps {
  initialMessages: Message[]
  currentUserId: string
  otherUser: Profile
}

export function ChatThreadClient({ initialMessages, currentUserId, otherUser }: ChatThreadClientProps) {
  const supabase = createClient()
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [newMessage, setNewMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const isVerified = otherUser.verified

  // Determine channel name
  const sortedUserIdPair = [currentUserId, otherUser.id].sort().join('-')
  const channelName = `chat:${sortedUserIdPair}`

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Mark unread messages from other user as read
  useEffect(() => {
    const markAsRead = async () => {
      const unreadIds = messages
        .filter(m => m.sender_id === otherUser.id && m.receiver_id === currentUserId && !m.read)
        .map(m => m.id)

      if (unreadIds.length > 0) {
        await supabase
          .from('messages')
          .update({ read: true })
          .in('id', unreadIds)
        
        // Optimistically update local state
        setMessages(prev => prev.map(m => 
          unreadIds.includes(m.id) ? { ...m, read: true } : m
        ))
      }
    }
    markAsRead()
  }, [messages, currentUserId, otherUser.id, supabase])

  // Real-time subscription
  useEffect(() => {
    const channel = supabase.channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT and UPDATE
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${currentUserId}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new as Message
            // Only add if it's from the other user in this thread
            if (newMsg.sender_id === otherUser.id) {
              setMessages(prev => [...prev, newMsg])
            }
          } else if (payload.eventType === 'UPDATE') {
            const updatedMsg = payload.new as Message
            setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m))
          }
        }
      )
      .subscribe()

    // CRITICAL: Cleanup is non-negotiable
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, channelName, currentUserId, otherUser.id])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || isSending) return

    setIsSending(true)
    const contentToSend = newMessage.trim()
    setNewMessage('') // clear immediately for better UX

    try {
      // Optimistic append
      const tempId = `temp-${Date.now()}`
      const optimisticMsg: Message = {
        id: tempId,
        sender_id: currentUserId,
        receiver_id: otherUser.id,
        content: contentToSend,
        read: false,
        created_at: new Date().toISOString()
      }
      setMessages(prev => [...prev, optimisticMsg])

      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: currentUserId,
          receiver_id: otherUser.id,
          content: contentToSend
        })
        .select()
        .single()

      if (error) throw error

      // Replace optimistic with real
      setMessages(prev => prev.map(m => m.id === tempId ? data : m))
    } catch (err) {
      console.error('Send error:', err)
      alert('Failed to send message')
      // Remove optimistic message on failure
      setMessages(prev => prev.filter(m => m.content !== contentToSend || m.sender_id !== currentUserId))
      setNewMessage(contentToSend) // restore draft
    } finally {
      setIsSending(false)
    }
  }

  // Calculate day dividers (simplified)
  let lastDay = ''

  return (
    <div className="flex-1 flex flex-col h-full relative">
      {/* Header */}
      <div className="shrink-0 p-4 border-b border-white/5 bg-neutral-900/40 backdrop-blur-md flex items-center gap-4 z-10">
        <Link href="/chat" className="p-2 -ml-2 rounded-full hover:bg-white/5 text-neutral-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Link href={`/profile/${otherUser.id}`} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10 overflow-hidden">
            {otherUser.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm font-bold text-indigo-300">
                {(otherUser.full_name || 'A').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-bold text-white group-hover:text-indigo-400 transition-colors">{otherUser.full_name || 'Anonymous User'}</h2>
              {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
            </div>
            <p className="text-xs text-neutral-500">{otherUser.branch || 'VIT Student'}</p>
          </div>
        </Link>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
            <span className="text-neutral-400 text-sm">Send a message to start the conversation</span>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.sender_id === currentUserId
            const date = new Date(msg.created_at)
            const dayStr = date.toLocaleDateString()
            
            let showDayDivider = false
            if (dayStr !== lastDay) {
              showDayDivider = true
              lastDay = dayStr
            }

            return (
              <React.Fragment key={msg.id}>
                {showDayDivider && (
                  <div className="flex justify-center my-6">
                    <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                      {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                )}
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div 
                    className={`max-w-[85%] sm:max-w-[75%] px-4 py-2.5 rounded-2xl ${
                      isMe 
                        ? 'bg-indigo-600 text-white rounded-br-sm' 
                        : 'bg-neutral-800 text-neutral-200 border border-white/5 rounded-bl-sm'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                  <div className={`flex items-center gap-1.5 mt-1 text-[10px] ${isMe ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    <span>{date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</span>
                    {isMe && (
                      <span className="flex items-center">
                        {msg.read ? (
                          <CheckCircle2 className="w-3 h-3 text-sky-400" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3 text-neutral-600" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </React.Fragment>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="shrink-0 p-4 border-t border-white/5 bg-neutral-900/60 backdrop-blur-xl z-10">
        <form onSubmit={handleSend} className="relative flex items-center">
          <input
            type="text"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            disabled={isSending}
            placeholder="Type a message..."
            className="w-full bg-neutral-950 border border-white/10 rounded-full pl-5 pr-14 py-3.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            className="absolute right-2 p-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-neutral-800 text-white rounded-full transition-colors disabled:text-neutral-500 flex items-center justify-center shadow-lg"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 -ml-0.5 mt-0.5" />}
          </button>
        </form>
      </div>
    </div>
  )
}
