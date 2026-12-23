'use client'

import React, { useState, useMemo } from 'react'
import { Search, Users, FilterX } from 'lucide-react'
import { Profile } from '@/lib/types'
import { UserCard } from './UserCard'

interface CollaboratorClientProps {
  initialProfiles: Profile[]
  currentUserId: string
}

export function CollaboratorClient({ initialProfiles, currentUserId }: CollaboratorClientProps) {
  const [profiles] = useState<Profile[]>(initialProfiles)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])

  const allAvailableSkills = useMemo(() => {
    const skillsSet = new Set<string>()
    profiles.forEach(p => {
      if (p.skills && Array.isArray(p.skills)) {
        p.skills.forEach(s => skillsSet.add(s))
      }
    })
    return Array.from(skillsSet).sort()
  }, [profiles])

  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    )
  }

  const filteredProfiles = useMemo(() => {
    return profiles.filter(profile => {
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch = !searchQuery || (
        (profile.full_name?.toLowerCase().includes(searchLower)) ||
        (profile.branch?.toLowerCase().includes(searchLower)) ||
        (profile.batch_year?.toLowerCase().includes(searchLower)) ||
        (profile.bio?.toLowerCase().includes(searchLower)) ||
        (profile.skills && profile.skills.some(s => s.toLowerCase().includes(searchLower)))
      )

      const matchesSkills = selectedSkills.length === 0 || selectedSkills.every(skill =>
        profile.skills && profile.skills.includes(skill)
      )

      return matchesSearch && matchesSkills
    })
  }, [profiles, searchQuery, selectedSkills])

  if (profiles.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '64px 0' }}>
        <Users style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
        <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>No students yet</h3>
        <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', maxWidth: '400px', margin: '0 auto' }}>
          As more verified VIT students join, they will appear here.
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Search Bar */}
      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--notion-text-tertiary)' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search by name, branch, year, or skills..."
          style={{
            width: '100%',
            paddingLeft: '36px',
            paddingRight: '12px',
            paddingTop: '9px',
            paddingBottom: '9px',
            border: '1px solid var(--notion-border-strong)',
            borderRadius: '6px',
            fontSize: '14px',
            color: 'var(--notion-text-primary)',
            background: '#fff',
            outline: 'none',
          }}
        />
      </div>

      {/* Skill Chips */}
      {allAvailableSkills.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--notion-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Filter by Skills
            </span>
            {selectedSkills.length > 0 && (
              <button
                onClick={() => setSelectedSkills([])}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--notion-red)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <FilterX style={{ width: '12px', height: '12px' }} />
                Clear
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {allAvailableSkills.map(skill => {
              const isSelected = selectedSkills.includes(skill)
              return (
                <button
                  key={skill}
                  onClick={() => toggleSkill(skill)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '99px',
                    border: isSelected ? '1px solid var(--notion-blue)' : '1px solid var(--notion-border)',
                    background: isSelected ? 'var(--notion-blue-light)' : 'transparent',
                    color: isSelected ? 'var(--notion-blue)' : 'var(--notion-text-secondary)',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {skill}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* User list */}
      {filteredProfiles.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredProfiles.map(profile => (
            <UserCard
              key={profile.id}
              profile={profile}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <Search style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>No matches found</h3>
          <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', margin: 0 }}>
            Try adjusting your search or removing some skill filters.
          </p>
        </div>
      )}
    </div>
  )
}
