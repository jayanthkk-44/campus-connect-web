import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AcademicNoteWithAuthor } from '@/lib/types'
import { NotesClient } from '@/components/notes/NotesClient'

export const dynamic = 'force-dynamic'

export default async function NotesPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  let notes: AcademicNoteWithAuthor[] = []
  
  try {
    const { data: rawNotes, error } = await supabase
      .from('academic_notes')
      .select(`
        *,
        profiles:user_id (
          id,
          full_name,
          avatar_url,
          verified
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw error
    
    // Map profiles handling array/single object
    notes = (rawNotes || []).map((n: any) => ({
      ...n,
      profiles: Array.isArray(n.profiles) ? n.profiles[0] || null : n.profiles || null
    }))
  } catch (err) {
    console.error('Error loading academic notes:', err)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Top Banner / Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <span>Academic Notes</span>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
            Resources
          </span>
        </h1>
        <p className="text-neutral-400 text-sm mt-0.5 max-w-2xl leading-relaxed">
          Access and share study materials, lecture notes, and previous year question papers. Organized by subject for easy discovery.
        </p>
      </div>

      <NotesClient initialNotes={notes} currentUserId={user.id} />
    </div>
  )
}
