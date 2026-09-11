'use client'

import React from 'react'
import Link from 'next/link'
import { CheckCircle2, MessageSquare, GraduationCap, Calendar, User as UserIcon } from 'lucide-react'
import { Profile } from '@/lib/types'

interface UserCardProps {
  profile: Profile
  currentUserId: string
}

export function UserCard({ profile, currentUserId }: UserCardProps) {
  const isMe = currentUserId === profile.id
  const displayName = profile.full_name || 'Anonymous Student'
  const isVerified = profile.verified

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const skills = profile.skills || []

  return (
    <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl hover:border-white/20 hover:bg-neutral-900/60 transition-all flex flex-col group h-full relative">
      <Link href={`/profile/${profile.id}`} className="absolute inset-0 z-0" aria-label={`View ${displayName}'s profile`} />
      
      {/* Header Profile Section */}
      <div className="p-5 flex items-start gap-4 z-10 pointer-events-none">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border-2 border-indigo-500/30 flex items-center justify-center font-extrabold text-indigo-300 text-xl shrink-0 shadow-inner">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt={displayName} className="w-full h-full object-cover rounded-2xl" />
          ) : (
            initials
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <h3 className="font-bold text-white text-lg truncate group-hover:text-indigo-400 transition-colors">
              {displayName}
            </h3>
            {isVerified && (
              <span title="Verified VIT Student" className="inline-flex items-center">
                <CheckCircle2 className="w-4 h-4 text-sky-400 fill-sky-400/20 shrink-0" />
              </span>
            )}
            {isMe && (
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[10px] font-semibold ml-1">
                YOU
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-xs text-neutral-400 mb-1">
            <span className="flex items-center gap-1 truncate">
              <GraduationCap className="w-3.5 h-3.5" />
              {profile.branch || 'Branch N/A'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs text-neutral-400">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {profile.graduation_year || 'Year N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* Bio Section */}
      <div className="px-5 pb-4 z-10 pointer-events-none flex-1">
        <p className="text-sm text-neutral-300 line-clamp-2 leading-relaxed">
          {profile.bio || 'This student hasn\'t added a bio yet.'}
        </p>
      </div>

      {/* Skills Tags */}
      {skills.length > 0 && (
        <div className="px-5 pb-4 z-10 pointer-events-none">
          <div className="flex flex-wrap gap-1.5">
            {skills.slice(0, 3).map((skill, idx) => (
              <span 
                key={idx} 
                className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-[11px] font-medium text-neutral-300"
              >
                {skill}
              </span>
            ))}
            {skills.length > 3 && (
              <span className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-[11px] font-medium text-neutral-400">
                +{skills.length - 3}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="mt-auto p-4 border-t border-white/5 z-10 relative">
        <div className="flex items-center gap-2">
          {!isMe ? (
            <Link 
              href={`/chat?user=${profile.id}`} 
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-600/20"
            >
              <MessageSquare className="w-4 h-4" />
              Message
            </Link>
          ) : (
            <Link 
              href="/profile" 
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all"
            >
              <UserIcon className="w-4 h-4" />
              Edit Profile
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
