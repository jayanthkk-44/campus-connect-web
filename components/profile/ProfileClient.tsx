'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, Edit2, X, Plus, Save, Loader2, Camera, Calendar, MapPin, Package, BookOpen, MessageSquare, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface ProfileClientProps {
  profile: Profile
  currentUserId: string
  posts: any[]
  listings: any[]
  events: any[]
  notes: any[]
}

export function ProfileClient({ profile, currentUserId, posts, listings, events, notes }: ProfileClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  
  // Form State
  const [fullName, setFullName] = useState(profile.full_name || '')
  const [graduationYear, setGraduationYear] = useState(profile.graduation_year || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [skills, setSkills] = useState<string[]>(profile.skills || [])
  const [newSkill, setNewSkill] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '')

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSkill.trim() || skills.includes(newSkill.trim())) return
    setSkills([...skills, newSkill.trim()])
    setNewSkill('')
  }

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter(s => s !== skillToRemove))
  }

  const handleAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const filePath = `${currentUserId}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { cacheControl: '3600', upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath)
      setAvatarUrl(data.publicUrl)
      
      // Auto save avatar update
      await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', currentUserId)
      router.refresh()
    } catch (err) {
      console.error('Avatar upload failed:', err)
      alert('Failed to upload avatar')
    } finally {
      setIsUploading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          graduation_year: graduationYear.trim(),
          bio: bio.trim(),
          skills,
          avatar_url: avatarUrl
        })
        .eq('id', currentUserId)

      if (error) throw error
      setIsEditing(false)
      router.refresh()
    } catch (err) {
      console.error('Profile save error:', err)
      alert('Failed to save profile')
    } finally {
      setIsSaving(false)
    }
  }

  // Active Tab State for Activity
  const [activeTab, setActiveTab] = useState<'posts'|'listings'|'events'|'notes'>('posts')

  return (
    <div className="space-y-8">
      {/* Profile Header Card */}
      <div className="bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {!isEditing ? (
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
            {/* Avatar */}
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-tr from-indigo-600 to-violet-500 border-4 border-neutral-900 flex items-center justify-center text-4xl font-extrabold text-white shadow-2xl shrink-0 overflow-hidden relative group">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                (fullName || 'U').charAt(0).toUpperCase()
              )}
            </div>

            {/* Details */}
            <div className="flex-1 text-center sm:text-left space-y-4 pt-2">
              <div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mb-1">
                  <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                    {fullName || 'Anonymous Student'}
                  </h1>
                  {profile.verified ? (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified VITian
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Unverified
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-neutral-400 mt-2">
                  <span>Batch: {graduationYear || 'Not specified'}</span>
                  <span>Branch: {profile.branch || 'Not specified'}</span>
                </div>

                {bio && (
                  <p className="text-neutral-300 text-sm sm:text-base mt-4 max-w-2xl leading-relaxed">
                    {bio}
                  </p>
                )}
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-2">
                  {skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs font-medium text-neutral-300">
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-4">
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Profile
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* EDIT MODE */
          <div className="space-y-6 relative z-10">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Edit Profile</h2>
              <button onClick={() => setIsEditing(false)} className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-neutral-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-8">
              {/* Avatar Edit */}
              <div className="flex flex-col items-center gap-4 shrink-0">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-32 h-32 rounded-3xl bg-neutral-950 border-2 border-dashed border-white/20 flex flex-col items-center justify-center text-neutral-400 hover:text-white hover:border-white/50 hover:bg-neutral-900 cursor-pointer transition-all overflow-hidden relative group"
                >
                  {isUploading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : avatarUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera className="w-6 h-6 text-white mb-1" />
                        <span className="text-xs font-semibold text-white">Change</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <Camera className="w-8 h-8 mb-2 opacity-50 group-hover:opacity-100 transition-opacity" />
                      <span className="text-xs font-medium">Upload Avatar</span>
                    </>
                  )}
                </div>
                <input type="file" ref={fileInputRef} accept="image/*" onChange={handleAvatarSelect} className="hidden" />
              </div>

              {/* Form Fields */}
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-300 mb-1.5">Graduation Year</label>
                    <input
                      type="text"
                      value={graduationYear}
                      onChange={e => setGraduationYear(e.target.value)}
                      className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Bio</label>
                  <textarea
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 text-white min-h-[80px] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-300 mb-1.5">Skills</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {skills.map(skill => (
                      <span key={skill} className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg text-sm flex items-center gap-1.5">
                        {skill}
                        <button type="button" onClick={() => handleRemoveSkill(skill)} className="hover:text-white"><X className="w-3.5 h-3.5" /></button>
                      </span>
                    ))}
                  </div>
                  <form onSubmit={handleAddSkill} className="flex gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={e => setNewSkill(e.target.value)}
                      placeholder="Add a skill (e.g. React, Python)"
                      className="flex-1 px-4 py-2 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 text-white text-sm"
                    />
                    <button type="submit" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium text-sm transition-colors flex items-center gap-1">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-white/5">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Activity Sections */}
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-xl">
        <div className="flex overflow-x-auto border-b border-white/10 scrollbar-hide">
          <button onClick={() => setActiveTab('posts')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'posts' ? 'text-indigo-400 border-b-2 border-indigo-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}>
            <MessageSquare className="w-4 h-4" /> Feed Posts ({posts.length})
          </button>
          <button onClick={() => setActiveTab('listings')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'listings' ? 'text-emerald-400 border-b-2 border-emerald-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}>
            <Package className="w-4 h-4" /> Listings ({listings.length})
          </button>
          <button onClick={() => setActiveTab('events')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'events' ? 'text-fuchsia-400 border-b-2 border-fuchsia-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}>
            <Calendar className="w-4 h-4" /> Events ({events.length})
          </button>
          <button onClick={() => setActiveTab('notes')} className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'notes' ? 'text-blue-400 border-b-2 border-blue-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}>
            <BookOpen className="w-4 h-4" /> Notes ({notes.length})
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'posts' && (
            <div className="space-y-3">
              {posts.length === 0 ? <p className="text-neutral-500 text-center py-8">No posts yet.</p> : posts.map(p => (
                <div key={p.id} className="p-4 rounded-xl bg-white/5 border border-white/5">
                  <p className="text-neutral-300 text-sm mb-2">{p.content}</p>
                  <div className="flex gap-4 text-xs text-neutral-500">
                    <span>{formatRelativeTime(p.created_at)}</span>
                    <span>{p.likes_count} likes</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'listings' && (
            <div className="space-y-3">
              {listings.length === 0 ? <p className="text-neutral-500 text-center py-8">No listings yet.</p> : listings.map(l => (
                <div key={l.id} className="flex justify-between items-center p-4 rounded-xl bg-white/5 border border-white/5">
                  <div>
                    <h4 className="font-medium text-neutral-200">{l.title}</h4>
                    <div className="flex gap-4 text-xs text-neutral-500 mt-1">
                      <span>₹{l.price}</span>
                      <span>{formatRelativeTime(l.created_at)}</span>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${l.status === 'sold' ? 'bg-neutral-800 text-neutral-500' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="space-y-3">
              {events.length === 0 ? <p className="text-neutral-500 text-center py-8">No events hosted yet.</p> : events.map(e => (
                <div key={e.id} className="p-4 rounded-xl bg-white/5 border border-white/5">
                  <h4 className="font-medium text-neutral-200 mb-1">{e.title}</h4>
                  <div className="flex gap-4 text-xs text-neutral-500">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {new Date(e.start_time).toLocaleDateString()}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {e.location}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-3">
              {notes.length === 0 ? <p className="text-neutral-500 text-center py-8">No notes uploaded yet.</p> : notes.map(n => (
                <div key={n.id} className="flex justify-between items-center p-4 rounded-xl bg-white/5 border border-white/5">
                  <div>
                    <h4 className="font-medium text-neutral-200">{n.title}</h4>
                    <div className="flex gap-4 text-xs text-neutral-500 mt-1">
                      <span>{n.subject}</span>
                      <span>{formatRelativeTime(n.created_at)}</span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
                    {n.download_count} DLs
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
