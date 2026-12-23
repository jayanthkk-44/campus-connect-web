'use client'

import React, { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, Edit2, X, Plus, Save, Loader2, Camera, Calendar, MapPin, Package, BookOpen, MessageSquare, ShieldCheck, FileText, Download } from 'lucide-react'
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
  isPublicView?: boolean
}

export function ProfileClient({ profile, currentUserId, posts, listings, events, notes, isPublicView = false }: ProfileClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  // Form State
  const [fullName, setFullName] = useState(profile.full_name || '')
  const [batchYear, setBatchYear] = useState(profile.batch_year || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [skills, setSkills] = useState<string[]>(profile.skills || [])
  const [newSkill, setNewSkill] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '')
  
  // New Academic Fields
  const [branch, setBranch] = useState(profile.branch || '')
  const [coursePrefix, setCoursePrefix] = useState(profile.course_prefix || '')
  const [semester, setSemester] = useState<string>(profile.semester ? profile.semester.toString() : '')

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
          batch_year: batchYear.trim(),
          bio: bio.trim(),
          skills,
          branch: branch.trim() || null,
          course_prefix: coursePrefix.trim().toUpperCase() || null,
          semester: semester ? parseInt(semester) : null,
          avatar_url: avatarUrl
        })
        .eq('id', currentUserId)

      if (error) throw error
      setIsEditing(false)
      router.refresh()
    } catch (err: any) {
      console.error('Profile save error:', err)
      alert('Failed to save profile: ' + (err.message || 'Unknown error'))
    } finally {
      setIsSaving(false)
    }
  }

  const [activeTab, setActiveTab] = useState<'posts' | 'listings' | 'events' | 'notes'>('posts')

  const initials = (profile.full_name || 'U')
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 12px',
    border: '1px solid #d8d8d5',
    borderRadius: '6px',
    fontSize: '14px',
    color: '#37352f',
    background: '#ffffff',
    outline: 'none',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '13px',
    fontWeight: 500,
    color: '#787774',
    marginBottom: '6px',
  }
  
  const branchOptions = ["CSE", "IT", "ECE", "EEE", "Mechanical", "Civil", "Chemical", "Biotech", "Aerospace", "Other"]
  const semesterOptions = ["1", "2", "3", "4", "5", "6", "7", "8"]

  // Formatting for display
  const secondaryLineParts = []
  if (profile.branch) secondaryLineParts.push(profile.branch)
  if (profile.batch_year) secondaryLineParts.push(profile.batch_year)
  const secondaryLine = secondaryLineParts.length > 0 ? secondaryLineParts.join(' · ') : profile.email

  return (
    <>
      <div style={{ background: '#ffffff', borderLeft: '1px solid #d8d8d5', borderRight: '1px solid #d8d8d5', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header Card */}
        <div style={{ padding: '32px', borderBottom: '1px solid #d8d8d5', position: 'relative' }}>
          
          <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px solid #e9e9e7', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f5', fontSize: '28px', fontWeight: 700, color: '#787774' }}>
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : initials}
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#37352f', lineHeight: 1.2, margin: 0 }}>
                  {profile.full_name || 'Anonymous Student'}
                </h1>
                {profile.verified && <CheckCircle2 style={{ width: '18px', height: '18px', color: '#2383e2' }} />}
              </div>
              <div style={{ fontSize: '14px', color: '#787774' }}>
                {secondaryLine}
              </div>
              <div style={{ fontSize: '13px', color: '#9b9a97' }}>
                {profile.email}
              </div>
            </div>

            {/* Actions */}
            <div>
              {!isPublicView && !isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #d8d8d5', background: 'transparent', color: '#37352f', padding: '8px 16px', borderRadius: '6px', fontSize: '14px', cursor: 'pointer', transition: 'background 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f7f7f5'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Edit2 style={{ width: '14px', height: '14px' }} />
                  Edit Profile
                </button>
              ) : isPublicView ? (
                <Link
                  href={`/chat/${profile.id}`}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#2383e2', color: '#ffffff', padding: '8px 16px', borderRadius: '6px', fontSize: '14px', fontWeight: 500, textDecoration: 'none', transition: 'background 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#1a75d1'}
                  onMouseLeave={e => e.currentTarget.style.background = '#2383e2'}
                >
                  <MessageSquare style={{ width: '14px', height: '14px' }} />
                  Message
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Info Section */}
        <div style={{ padding: '24px 32px', borderBottom: '1px solid #d8d8d5' }}>
          {/* Bio */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', marginBottom: '8px', fontWeight: 600 }}>Bio</div>
            {profile.bio ? (
              <div style={{ fontSize: '15px', color: '#37352f', lineHeight: 1.6 }}>{profile.bio}</div>
            ) : (
              <div style={{ fontSize: '15px', color: '#9b9a97', fontStyle: 'italic' }}>No bio yet</div>
            )}
          </div>

          {/* Academic Info */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', marginBottom: '12px', fontWeight: 600 }}>Academic</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', color: '#787774' }}>Branch</span>
                <span style={{ fontSize: '14px', color: '#37352f' }}>{profile.branch || <span style={{ color: '#9b9a97' }}>—</span>}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', color: '#787774' }}>Course Code Prefix</span>
                <span style={{ fontSize: '14px', color: '#37352f' }}>{profile.course_prefix || <span style={{ color: '#9b9a97' }}>—</span>}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', color: '#787774' }}>Current Semester</span>
                <span style={{ fontSize: '14px', color: '#37352f' }}>{profile.semester || <span style={{ color: '#9b9a97' }}>—</span>}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontSize: '13px', color: '#787774' }}>Graduation Year</span>
                <span style={{ fontSize: '14px', color: '#37352f' }}>{profile.batch_year || <span style={{ color: '#9b9a97' }}>—</span>}</span>
              </div>
            </div>
          </div>

          {/* Skills */}
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#787774', marginBottom: '12px', fontWeight: 600 }}>Skills</div>
            {profile.skills && profile.skills.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {profile.skills.map((skill, idx) => (
                  <span key={idx} style={{ background: '#f7f7f5', border: '1px solid #e9e9e7', padding: '4px 12px', borderRadius: '999px', fontSize: '12px', color: '#37352f' }}>
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '15px', color: '#9b9a97' }}>No skills added yet</div>
            )}
          </div>
        </div>

        {/* Activity Tabs */}
        <div style={{ position: 'sticky', top: 0, background: '#ffffff', zIndex: 10, borderBottom: '1px solid #d8d8d5', display: 'flex', gap: '24px', padding: '0 32px' }}>
          {[
            { key: 'posts', label: `Feed Posts (${posts.length})` },
            { key: 'listings', label: `Listings (${listings.length})` },
            { key: 'events', label: `Events (${events.length})` },
            { key: 'notes', label: `Notes (${notes.length})` },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              style={{
                padding: '12px 8px',
                fontSize: '14px',
                fontWeight: activeTab === key ? 600 : 400,
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === key ? '2px solid #37352f' : '2px solid transparent',
                color: activeTab === key ? '#37352f' : '#787774',
                cursor: 'pointer',
                marginBottom: '-1px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={e => { if (activeTab !== key) e.currentTarget.style.color = '#37352f' }}
              onMouseLeave={e => { if (activeTab !== key) e.currentTarget.style.color = '#787774' }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Activity Content */}
        <div style={{ flex: 1, background: '#ffffff' }}>
          {activeTab === 'posts' && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {posts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 0' }}>
                  <MessageSquare style={{ width: '40px', height: '40px', color: '#9b9a97', margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', color: '#787774' }}>No posts yet</div>
                </div>
              ) : posts.map(p => (
                <div key={p.id} style={{ padding: '16px 32px', borderBottom: '1px solid #e9e9e7', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#f7f7f5', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', fontWeight: 600, color: '#787774' }}>
                    {profile.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : initials}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600, fontSize: '15px', color: '#37352f' }}>{profile.full_name}</span>
                      <span style={{ fontSize: '14px', color: '#9b9a97' }}>·</span>
                      <span style={{ fontSize: '14px', color: '#787774' }}>{formatRelativeTime(p.created_at)}</span>
                    </div>
                    <div style={{ fontSize: '15px', color: '#37352f', lineHeight: 1.5 }}>
                      {p.content}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'listings' && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {listings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 0' }}>
                  <Package style={{ width: '40px', height: '40px', color: '#9b9a97', margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', color: '#787774' }}>No listings yet</div>
                </div>
              ) : listings.map(l => (
                <Link href={`/marketplace/${l.id}`} key={l.id} style={{ textDecoration: 'none', padding: '16px 32px', borderBottom: '1px solid #e9e9e7', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '6px', background: '#f7f7f5', border: '1px solid #e9e9e7', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Package style={{ width: '24px', height: '24px', color: '#9b9a97' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', margin: '0 0 2px' }}>{l.title}</h4>
                    <div style={{ fontSize: '13px', color: '#787774', display: 'flex', gap: '12px' }}>
                      <span style={{ fontWeight: 500, color: '#2383e2' }}>₹{l.price}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(l.created_at)}</span>
                    </div>
                  </div>
                  <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', background: l.status === 'sold' ? '#f7f7f5' : '#eaf5ee', color: l.status === 'sold' ? '#9b9a97' : '#0f7b6c', border: `1px solid ${l.status === 'sold' ? '#e9e9e7' : '#0f7b6c4d'}` }}>
                    {l.status}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {activeTab === 'events' && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {events.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 0' }}>
                  <Calendar style={{ width: '40px', height: '40px', color: '#9b9a97', margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', color: '#787774' }}>No events yet</div>
                </div>
              ) : events.map(e => (
                <Link href={`/events/${e.id}`} key={e.id} style={{ textDecoration: 'none', padding: '16px 32px', borderBottom: '1px solid #e9e9e7', display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ width: '48px', height: '48px', flexShrink: 0, textAlign: 'center', background: '#f7f7f5', border: '1px solid #e9e9e7', borderRadius: '6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ fontSize: '9px', fontWeight: 600, color: '#787774', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      {new Date(e.start_time).toLocaleString('en-US', { month: 'short' })}
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#37352f', lineHeight: 1 }}>
                      {new Date(e.start_time).getDate()}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', margin: '0 0 2px' }}>{e.title}</h4>
                    <div style={{ fontSize: '13px', color: '#787774', display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin style={{ width: '12px', height: '12px' }} /> {e.location}</span>
                      <span>·</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {new Date(e.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {activeTab === 'notes' && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {notes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '64px 0' }}>
                  <BookOpen style={{ width: '40px', height: '40px', color: '#9b9a97', margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', color: '#787774' }}>No notes yet</div>
                </div>
              ) : notes.map(n => (
                <div key={n.id} style={{ padding: '16px 32px', borderBottom: '1px solid #e9e9e7', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '6px', background: '#f7f7f5', border: '1px solid #e9e9e7', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText style={{ width: '24px', height: '24px', color: '#9b9a97' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#37352f', margin: '0 0 2px' }}>{n.title}</h4>
                    <div style={{ fontSize: '13px', color: '#787774', display: 'flex', gap: '8px' }}>
                      <span>{n.subject}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(n.created_at)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500, color: '#787774' }}>
                    <Download style={{ width: '14px', height: '14px' }} />
                    {n.download_count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal Overlay */}
      {isEditing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)' }}>
            
            {/* Modal Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e9e9e7', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#ffffff', zIndex: 1 }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#37352f' }}>Edit Profile</h2>
              <button onClick={() => setIsEditing(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px', color: '#787774' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Avatar Upload */}
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{ width: '96px', height: '96px', borderRadius: '50%', border: '2px dashed #d8d8d5', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', position: 'relative', background: '#f7f7f5' }}
                >
                  {isUploading ? (
                    <Loader2 style={{ width: '24px', height: '24px', color: '#787774', animation: 'spin 1s linear infinite' }} />
                  ) : avatarUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '0'}
                      >
                        <Camera style={{ width: '24px', height: '24px', color: '#ffffff' }} />
                      </div>
                    </>
                  ) : (
                    <>
                      <Camera style={{ width: '24px', height: '24px', color: '#787774' }} />
                      <span style={{ fontSize: '11px', color: '#787774', marginTop: '6px', fontWeight: 500 }}>Upload</span>
                    </>
                  )}
                </div>
                <input type="file" ref={fileInputRef} accept="image/*" onChange={handleAvatarSelect} style={{ display: 'none' }} />
              </div>

              <div>
                <label style={labelStyle}>Full Name</label>
                <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} style={inputStyle} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>Branch</label>
                  <select value={branch} onChange={e => setBranch(e.target.value)} style={inputStyle}>
                    <option value="">Select Branch...</option>
                    {branchOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Graduation Year</label>
                  <input type="text" value={batchYear} onChange={e => setBatchYear(e.target.value)} placeholder="e.g. 2024" style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={labelStyle}>Course Code Prefix <span style={{ fontWeight: 400, color: '#9b9a97' }}>(Optional)</span></label>
                  <input type="text" maxLength={6} placeholder="e.g. BCSE" value={coursePrefix} onChange={e => setCoursePrefix(e.target.value.toUpperCase())} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Current Semester <span style={{ fontWeight: 400, color: '#9b9a97' }}>(Optional)</span></label>
                  <select value={semester} onChange={e => setSemester(e.target.value)} style={inputStyle}>
                    <option value="">Select Semester...</option>
                    {semesterOptions.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Bio</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' as const }}
                />
              </div>

              <div>
                <label style={labelStyle}>Skills</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                  {skills.map(skill => (
                    <span key={skill} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 10px', background: '#f7f7f5', color: '#37352f', border: '1px solid #e9e9e7', borderRadius: '999px', fontSize: '13px' }}>
                      {skill}
                      <button type="button" onClick={() => handleRemoveSkill(skill)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 0 0 4px', color: '#9b9a97', display: 'flex', alignItems: 'center' }}>
                        <X style={{ width: '12px', height: '12px' }} />
                      </button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    placeholder="Add a skill..."
                    style={{ ...inputStyle, flex: 1 }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddSkill(e)
                      }
                    }}
                  />
                  <button type="button" onClick={handleAddSkill} style={{ padding: '8px 16px', background: '#2383e2', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}>
                    Add
                  </button>
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #e9e9e7', display: 'flex', justifyContent: 'flex-end', gap: '12px', background: '#f7f7f5', borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
              <button
                onClick={() => setIsEditing(false)}
                style={{ padding: '8px 16px', background: 'transparent', border: '1px solid #d8d8d5', borderRadius: '6px', fontSize: '14px', fontWeight: 500, color: '#37352f', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: '#2383e2', color: '#ffffff', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 600, cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.7 : 1 }}
              >
                {isSaving ? <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} /> : <Save style={{ width: '16px', height: '16px' }} />}
                Save Changes
              </button>
            </div>
            
          </div>
        </div>
      )}
    </>
  )
}
