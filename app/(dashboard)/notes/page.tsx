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
        ),
        note_tags (
          tag:tags (
            id,
            name,
            slug,
            color
          )
        )
      `)
      .order('created_at', { ascending: false })

    if (error) throw error

    notes = (rawNotes || []).map((n: any) => ({
      ...n,
      profiles: Array.isArray(n.profiles) ? n.profiles[0] || null : n.profiles || null,
      note_tags: n.note_tags || []
    }))
  } catch (err) {
    console.error('Error loading academic notes:', err)
  }

  return (
    <div className="mx-auto w-full px-8 py-10 max-w-4xl">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-[32px] font-bold tracking-tight text-[color:var(--notion-text-primary)] mb-1 leading-tight">
          Notes Hub
        </h1>
        <p className="text-[14px] text-[color:var(--notion-text-secondary)] mt-1 mb-0">
          Shared notes and study materials, organized by subject.
        </p>
      </div>
      <div className="border-t border-[color:var(--notion-border)] mb-8"></div>

      <NotesClient initialNotes={notes} currentUserId={user.id} />
    </div>
  )
}
