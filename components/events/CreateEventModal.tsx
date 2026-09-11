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
  const nowStr = new Date().toISOString().slice(0, 16)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-neutral-900 border border-white/10 rounded-3xl w-full max-w-2xl shadow-2xl relative my-auto">
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-fuchsia-400" />
            Host an Event
          </h2>
          <button 
            onClick={handleClose}
            className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-neutral-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Event Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Intro to Machine Learning Workshop"
                className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1.5">Description</label>
              <textarea
                required
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="What is this event about?"
                className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors resize-none min-h-[100px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Location</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MapPin className="w-4 h-4 text-neutral-500" />
                  </div>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="e.g. SJT 402"
                    className="w-full pl-9 pr-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Max Attendees (Optional)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Users className="w-4 h-4 text-neutral-500" />
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={maxAttendees}
                    onChange={e => setMaxAttendees(e.target.value)}
                    placeholder="No limit"
                    className="w-full pl-9 pr-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white placeholder-neutral-600 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">Start Time</label>
                <input
                  type="datetime-local"
                  required
                  min={nowStr}
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white transition-colors [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">End Time</label>
                <input
                  type="datetime-local"
                  required
                  min={startTime || nowStr}
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full px-4 py-2.5 bg-neutral-950 border border-white/10 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-white transition-colors [color-scheme:dark]"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 flex justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 rounded-xl font-medium text-neutral-300 hover:text-white hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 active:bg-fuchsia-700 text-white font-semibold transition-all shadow-lg shadow-fuchsia-600/20 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
