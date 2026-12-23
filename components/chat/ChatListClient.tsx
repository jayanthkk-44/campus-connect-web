'use client'

import React from 'react'
import Link from 'next/link'
import { MessageSquare, CheckCircle2 } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'

interface Conversation {
  otherUser: any
  lastMessage: any
  unreadCount: number
}

interface ChatListClientProps {
  conversations: Conversation[]
  currentUserId: string
}

export function ChatListClient({ conversations, currentUserId }: ChatListClientProps) {
  if (conversations.length === 0) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 32px', textAlign: 'center' }}>
        <MessageSquare style={{ width: '32px', height: '32px', color: '#9b9a97', marginBottom: '12px' }} />
        <h3 style={{ fontSize: '16px', fontWeight: 500, color: '#37352f', margin: '0 0 6px' }}>No messages yet</h3>
        <p style={{ fontSize: '14px', color: '#787774', maxWidth: '360px', margin: '0 0 16px' }}>
          Start a conversation by messaging someone from the marketplace or collaborators.
        </p>
        <Link
          href="/collaborator"
          style={{ padding: '6px 12px', border: '1px solid #d8d8d5', borderRadius: '6px', fontSize: '14px', fontWeight: 500, color: '#37352f', textDecoration: 'none' }}
        >
          Browse Directory
        </Link>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conv, idx) => {
        const { otherUser, lastMessage, unreadCount } = conv
        if (!otherUser) return null

        const isMeLastSender = lastMessage.sender_id === currentUserId
        const isVerified = otherUser.verified

        const initials = (otherUser.full_name || 'A')
          .split(' ')
          .map((n: string) => n[0])
          .join('')
          .substring(0, 2)
          .toUpperCase()

        return (
          <Link
            key={otherUser.id}
            href={`/chat/${otherUser.id}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px',
              borderBottom: '1px solid #d8d8d5',
              textDecoration: 'none',
              background: '#ffffff',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f7f7f5'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = '#ffffff'}
          >
            {/* Avatar */}
            <div
              style={{
                width: '48px', height: '48px', borderRadius: '50%',
                background: '#f7f7f5',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '14px', fontWeight: 700, color: '#787774',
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

            {/* Content Column */}
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {otherUser.full_name || 'Anonymous User'}
                </span>
                {isVerified && <CheckCircle2 style={{ width: '14px', height: '14px', color: '#2383e2', flexShrink: 0 }} />}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <p style={{ fontSize: '14px', color: unreadCount > 0 ? '#37352f' : '#787774', fontWeight: unreadCount > 0 ? 600 : 400, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {isMeLastSender && <span style={{ color: '#9b9a97', marginRight: '4px' }}>You:</span>}
                  {lastMessage.content}
                </p>
                {unreadCount > 0 && (
                  <span
                    style={{
                      width: '16px', height: '16px',
                      borderRadius: '50%',
                      background: '#2383e2',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </div>
            </div>

            {/* Right Area (Timestamp) */}
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'flex-start', height: '100%' }}>
              <span style={{ fontSize: '12px', color: '#787774', textAlign: 'right' }}>
                {formatRelativeTime(lastMessage.created_at)}
              </span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
