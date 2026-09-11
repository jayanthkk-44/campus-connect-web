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
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">No messages yet</h3>
        <p className="text-neutral-400 text-sm max-w-sm">
          Start a conversation by messaging an organizer from an event or a seller from the marketplace.
        </p>
        <Link 
          href="/collaborator"
          className="mt-6 px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-colors"
        >
          Browse Directory
        </Link>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar">
      {conversations.map((conv, idx) => {
        const { otherUser, lastMessage, unreadCount } = conv
        if (!otherUser) return null
        
        const isMeLastSender = lastMessage.sender_id === currentUserId
        const isVerified = otherUser.verified

        return (
          <Link 
            key={otherUser.id} 
            href={`/chat/${otherUser.id}`}
            className={`block p-4 sm:p-5 border-b border-white/5 hover:bg-white/5 transition-colors ${idx === 0 ? 'rounded-t-3xl' : ''}`}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10 relative overflow-hidden">
                {otherUser.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-indigo-300">
                    {(otherUser.full_name || 'A').charAt(0).toUpperCase()}
                  </span>
                )}
                {unreadCount > 0 && (
                  <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-neutral-900" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-semibold text-white truncate">{otherUser.full_name || 'Anonymous User'}</span>
                    {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                  </div>
                  <span className="text-[10px] sm:text-xs text-neutral-500 shrink-0">
                    {formatRelativeTime(lastMessage.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <p className={`text-sm truncate ${unreadCount > 0 ? 'text-white font-medium' : 'text-neutral-400'}`}>
                    {isMeLastSender && <span className="text-neutral-500 mr-1">You:</span>}
                    {lastMessage.content}
                  </p>
                  {unreadCount > 0 && (
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-[10px] font-bold text-white shrink-0">
                      {unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
