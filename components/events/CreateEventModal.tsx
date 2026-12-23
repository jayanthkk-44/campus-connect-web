'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, Calendar, MapPin, Users, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface CreateEventModalProps {
  userId: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function CreateEventModal({ userId, isOpen, onClose, onSuccess }: CreateEventModalProps) {
  const router = useRouter()
  const supabase = createClient()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [maxAttendees, setMaxAttendees] = useState('')
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setLocation('')
    setStartTime('')
    setEndTime('')
    setMaxAttendees('')
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !description.trim() || !location.trim() || !startTime || !endTime) {
      setError('Please fill all required fields.')
      return
    }

    const start = new Date(startTime)
    const end = new Date(endTime)

    if (end <= start) {
      setError('End time must be after start time.')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const { error: insertError } = await supabase.from('events').insert({
        organizer_id: userId,
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        max_attendees: maxAttendees ? parseInt(maxAttendees, 10) : null
      })

      if (insertError) throw insertError

      resetForm()
      if (onSuccess) onSuccess()
      onClose()
      router.refresh()
    } catch (err: any) {
      console.error('Create event error:', err)
      setError(err.message || 'Failed to create event.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get current datetime string for min attribute
  const now = new Date()
const nowStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 16)

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', background: 'rgba(15, 15, 15, 0.5)', overflowY: 'auto' }}>
      <div style={{ background: '#ffffff', border: '1px solid var(--notion-border)', borderRadius: '8px', boxShadow: '0 4px 24px rgba(0, 0, 0, 0.08)', padding: '24px', width: '100%', maxWidth: '560px', position: 'relative', margin: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--notion-border)', paddingBottom: '20px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--notion-text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar style={{ width: '20px', height: '20px', color: 'var(--notion-text-primary)' }} />
            Host an Event
          </h2>
          <button 
            onClick={handleClose}
            style={{ padding: '4px', borderRadius: '4px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--notion-text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
          >
            <X style={{ width: '16px', height: '16px' }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {error && (
            <div style={{ padding: '12px 16px', background: '#fee2e2', border: '1px solid #fecaca', color: '#ef4444', fontSize: '14px', borderRadius: '6px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Event Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Intro to Machine Learning Workshop"
                style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Description</label>
              <textarea
                required
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="What is this event about?"
                style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none', resize: 'vertical', minHeight: '100px' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Location</label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                    <MapPin style={{ width: '16px', height: '16px', color: 'var(--notion-text-tertiary)' }} />
                  </div>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="e.g. SJT 402"
                    style={{ width: '100%', paddingLeft: '36px', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px 8px 36px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Max Attendees (Optional)</label>
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', pointerEvents: 'none' }}>
                    <Users style={{ width: '16px', height: '16px', color: 'var(--notion-text-tertiary)' }} />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={maxAttendees}
                    onChange={e => setMaxAttendees(e.target.value)}
                    placeholder="No limit"
                    style={{ width: '100%', paddingLeft: '36px', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px 8px 36px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>Start Time</label>
                <input
                  type="datetime-local"
                  required
                  min={nowStr}
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>End Time</label>
                <input
                  type="datetime-local"
                  required
                  min={startTime || nowStr}
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  style={{ width: '100%', background: '#ffffff', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', padding: '8px 12px', fontSize: '14px', color: 'var(--notion-text-primary)', outline: 'none' }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'var(--notion-blue)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.15)' }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--notion-border-strong)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={handleClose}
              style={{ background: 'transparent', color: 'var(--notion-text-secondary)', padding: '8px 16px', borderRadius: '6px', fontWeight: 500, fontSize: '14px', border: 'none', cursor: 'pointer' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--notion-bg-hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--notion-blue)', color: '#ffffff', padding: '8px 16px', borderRadius: '6px', fontWeight: 500, fontSize: '14px', border: 'none', cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.7 : 1 }}
            >
              {isSubmitting && <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />}
              {isSubmitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
