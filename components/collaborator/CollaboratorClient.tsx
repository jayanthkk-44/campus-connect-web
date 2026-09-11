'use client'

import React, { useState, useMemo } from 'react'
import { Search, Users, Sparkles, FilterX } from 'lucide-react'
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

  // Extract all unique skills across all profiles to generate the filter chips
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
      // 1. Search Query Match
      const searchLower = searchQuery.toLowerCase()
      const matchesSearch = !searchQuery || (
        (profile.full_name?.toLowerCase().includes(searchLower)) ||
        (profile.branch?.toLowerCase().includes(searchLower)) ||
        (profile.graduation_year?.toLowerCase().includes(searchLower)) ||
        (profile.bio?.toLowerCase().includes(searchLower)) ||
        (profile.skills && profile.skills.some(s => s.toLowerCase().includes(searchLower)))
      )

      // 2. Skill Chips Match (if any selected, profile MUST have ALL selected skills or at least ONE? Let's do ALL)
      const matchesSkills = selectedSkills.length === 0 || selectedSkills.every(skill => 
        profile.skills && profile.skills.includes(skill)
      )

      return matchesSearch && matchesSkills
    })
  }, [profiles, searchQuery, selectedSkills])

  // Handle empty state gracefully
  if (profiles.length === 0) {
    return (
      <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-lg">
          <Users className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto">
          <h3 className="text-xl font-bold text-white">No students yet</h3>
          <p className="text-neutral-400 text-sm mt-2 leading-relaxed">
            The collaborator directory is currently empty. As more verified VIT students join the platform, they will appear here!
          </p>
          <div className="mt-6">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.origin)
                alert('App link copied to clipboard!')
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              Invite Friends
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Filters & Search Header */}
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-xl space-y-5">
        
        {/* Search Bar */}
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-neutral-500" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, branch, graduation year, or skills..."
            className="block w-full pl-11 pr-4 py-3.5 border border-white/10 rounded-2xl leading-5 bg-neutral-950 text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors text-sm sm:text-base"
          />
        </div>

        {/* Skill Chips */}
        {allAvailableSkills.length > 0 && (
          <div className="pt-2">
            <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              Filter by Skills
              {selectedSkills.length > 0 && (
                <button 
                  onClick={() => setSelectedSkills([])}
                  className="inline-flex items-center gap-1 text-[10px] text-red-400 hover:text-red-300 transition-colors ml-2 bg-red-500/10 px-2 py-0.5 rounded-full"
                >
                  <FilterX className="w-3 h-3" /> Clear
                </button>
              )}
            </h4>
            <div className="flex flex-wrap gap-2">
              {allAvailableSkills.map(skill => {
                const isSelected = selectedSkills.includes(skill)
                return (
                  <button
                    key={skill}
                    onClick={() => toggleSkill(skill)}
                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                      isSelected 
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25 border border-indigo-400/30' 
                        : 'bg-white/5 text-neutral-300 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    {skill}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grid of Users */}
      {filteredProfiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProfiles.map(profile => (
            <UserCard 
              key={profile.id} 
              profile={profile} 
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-400 shadow-lg mb-4">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-white">No matches found</h3>
          <p className="text-neutral-400 text-sm mt-1">
            Try adjusting your search query or removing some skill filters.
          </p>
        </div>
      )}
    </div>
  )
}
