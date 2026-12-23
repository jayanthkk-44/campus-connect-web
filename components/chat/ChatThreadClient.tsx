'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { Send, CheckCircle2, ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Message, Profile } from '@/lib/types'

interface ChatThreadClientProps {
  initialMessages: Message[]
  currentUserId: string
  otherUser: Profile & { email?: string; batch_year?: string | null }
}

export function ChatThreadClient({ initialMessages, currentUserId, otherUser }: ChatThreadClientProps) {
  // Performance: memoize supabase client creation
  const supabase = useMemo(() => createClient(), [])
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [newMessage, setNewMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [isInputFocused, setIsInputFocused] = useState(false)

  const isVerified = otherUser.verified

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
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${currentUserId}`
        },
        (payload) => {
          const newMsg = payload.new as Message
          if (newMsg.sender_id === otherUser.id) {
            setMessages(prev => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg])
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${currentUserId}`
        },
        (payload) => {
          const updatedMsg = payload.new as Message
          if (updatedMsg.receiver_id === otherUser.id) {
            setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, channelName, currentUserId, otherUser.id])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || isSending) return

    setIsSending(true)
    const contentToSend = newMessage.trim()
    setNewMessage('')
    const tempId = `temp-${Date.now()}`

    try {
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
      setMessages(prev => prev.map(m => m.id === tempId ? data : m))
    } catch (err) {
      console.error('Send error:', err)
      alert('Failed to send message')
      setMessages(prev => prev.filter(m => m.id !== tempId))
      setNewMessage(contentToSend)
    } finally {
      setIsSending(false)
    }
  }

  let lastDay = ''
  const initials = (otherUser.full_name || 'A')
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const secondaryLineParts: string[] = []
  if (otherUser.branch) secondaryLineParts.push(otherUser.branch)
    const batchOrGrad = otherUser.batch_year
  if (batchOrGrad) secondaryLineParts.push(batchOrGrad)
  const secondaryLine = secondaryLineParts.length > 0 ? secondaryLineParts.join(' · ') : (otherUser.email || 'VIT Student')

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {/* Header */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          flexShrink: 0,
          padding: '12px 16px',
          borderBottom: '1px solid #d8d8d5',
          background: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <Link
          href="/chat"
          style={{ padding: '4px', borderRadius: '6px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#787774', textDecoration: 'none', display: 'flex', alignItems: 'center' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#37352f'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#787774'}
        >
          <ArrowLeft style={{ width: '20px', height: '20px' }} />
        </Link>
        <div
          style={{
            width: '40px', height: '40px', borderRadius: '50%',
            background: '#f7f7f5',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', fontWeight: 700, color: '#787774',
            overflow: 'hidden', flexShrink: 0, border: '1px solid #e9e9e7',
          }}
        >
          {otherUser.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={otherUser.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            initials
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {otherUser.full_name || 'Anonymous User'}
            </span>
            {isVerified && <CheckCircle2 style={{ width: '14px', height: '14px', color: '#2383e2', flexShrink: 0 }} />}
          </div>
          <p style={{ fontSize: '13px', color: '#787774', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {secondaryLine}
          </p>
        </div>
        <Link 
          href={`/profile/${otherUser.id}`} 
          style={{ fontSize: '14px', color: '#2383e2', textDecoration: 'none', fontWeight: 500 }}
        >
          View Profile
        </Link>
      </div>

      {/* Messages Area */}
      <div
        className="custom-scrollbar"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '14px', color: '#787774' }}>Send a message to start the conversation.</span>
          </div>
        ) : (
          messages.map((msg) => {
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
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0' }}>
                    <span
                      style={{
                        padding: '4px 12px',
                        border: '1px solid #e9e9e7',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        color: '#787774',
                        background: '#f7f7f5',
                      }}
                    >
                      {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: '12px' }}>
                  <div
                    style={{
                      maxWidth: '70%',
                      padding: '10px 14px',
                      borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      background: isMe ? '#2383e2' : '#f7f7f5',
                      color: isMe ? '#ffffff' : '#37352f',
                      border: isMe ? 'none' : '1px solid #e9e9e7',
                      fontSize: '15px',
                      lineHeight: 1.5,
                      wordBreak: 'break-word',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {msg.content}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '11px', color: '#787774' }}>
                    <span>{date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</span>
                    {isMe && (
                      <CheckCircle2 style={{ width: '12px', height: '12px', color: msg.read ? '#2383e2' : '#787774' }} />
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
      <div
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 10,
          flexShrink: 0,
          padding: '12px 16px',
          borderTop: '1px solid #d8d8d5',
          background: '#ffffff',
        }}
      >
        <form onSubmit={handleSend} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="text"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            disabled={isSending}
            placeholder="Type a message..."
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            style={{
              flex: 1,
              padding: '10px 16px',
              border: `1px solid ${isInputFocused ? '#2383e2' : '#d8d8d5'}`,
              borderRadius: '9999px',
              fontSize: '14px',
              color: '#37352f',
              background: '#ffffff',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            style={{
              width: '40px', height: '40px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: !newMessage.trim() || isSending ? '#a5d0f5' : '#2383e2',
              color: '#ffffff',
              border: 'none',
              borderRadius: '50%',
              cursor: !newMessage.trim() || isSending ? 'not-allowed' : 'pointer',
              flexShrink: 0,
              transition: 'background 0.2s'
            }}
          >
            {isSending ? <Loader2 style={{ width: '18px', height: '18px', animation: 'spin 1s linear infinite' }} /> : <Send style={{ width: '18px', height: '18px' }} />}
          </button>
        </form>
      </div>
    </div>
  )
}