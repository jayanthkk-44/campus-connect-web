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
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const skills = profile.skills || []

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px 0',
        borderBottom: '1px solid var(--notion-border)',
      }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
    >
      {/* Avatar */}
      <Link href={`/profile/${profile.id}`} style={{ textDecoration: 'none', flexShrink: 0 }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'var(--notion-blue-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--notion-blue)',
            overflow: 'hidden',
          }}
        >
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            initials
          )}
        </div>
      </Link>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', marginBottom: '2px' }}>
          <Link href={`/profile/${profile.id}`} style={{ textDecoration: 'none' }}>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--notion-text-primary)' }}>{displayName}</span>
          </Link>
          {isVerified && <CheckCircle2 style={{ width: '13px', height: '13px', color: 'var(--notion-blue)', flexShrink: 0 }} />}
          {isMe && <span style={{ fontSize: '11px', padding: '1px 6px', background: 'var(--notion-bg-hover)', border: '1px solid var(--notion-border)', borderRadius: '4px', color: 'var(--notion-text-secondary)' }}>You</span>}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--notion-text-secondary)', marginBottom: '5px' }}>
          {[profile.branch, profile.batch_year].filter(Boolean).join(' · ')}
        </div>
        {skills.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {skills.slice(0, 4).map((skill, idx) => (
              <span
                key={idx}
                style={{ padding: '2px 8px', borderRadius: '99px', border: '1px solid var(--notion-border)', fontSize: '11px', color: 'var(--notion-text-secondary)' }}
              >
                {skill}
              </span>
            ))}
            {skills.length > 4 && (
              <span style={{ fontSize: '11px', color: 'var(--notion-text-tertiary)' }}>+{skills.length - 4}</span>
            )}
          </div>
        )}
      </div>

      {/* Action */}
      <div style={{ flexShrink: 0 }}>
        {!isMe ? (
          <Link
            href={`/chat/${profile.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              border: '1px solid var(--notion-border-strong)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 500,
              color: 'var(--notion-text-primary)',
              textDecoration: 'none',
              background: 'transparent',
            }}
          >
            <MessageSquare style={{ width: '13px', height: '13px' }} />
            Message
          </Link>
        ) : (
          <Link
            href="/profile"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              border: '1px solid var(--notion-border-strong)',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 500,
              color: 'var(--notion-text-secondary)',
              textDecoration: 'none',
            }}
          >
            <UserIcon style={{ width: '13px', height: '13px' }} />
            Edit Profile
          </Link>
        )}
      </div>
    </div>
  )
}
