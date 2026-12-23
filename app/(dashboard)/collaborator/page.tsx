import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Profile } from '@/lib/types'
import { CollaboratorClient } from '@/components/collaborator/CollaboratorClient'

export const dynamic = 'force-dynamic'

export default async function CollaboratorPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  let profiles: Profile[] = []

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('verified', true)
      .order('created_at', { ascending: false })

    if (error) throw error
    profiles = data || []
  } catch (err) {
    console.error('Error loading collaborator profiles:', err)
  }

  return (
    <div className="mx-auto w-full px-8 py-10 max-w-4xl">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-[32px] font-bold tracking-tight text-[color:var(--notion-text-primary)] mb-1 leading-tight">
          Collaborators
        </h1>
        <p className="text-[14px] text-[color:var(--notion-text-secondary)] mt-1 mb-0">
          Find classmates by skill or interest.
        </p>
      </div>
      <div className="border-t border-[color:var(--notion-border)] mb-8"></div>

      <CollaboratorClient initialProfiles={profiles} currentUserId={user.id} />
    </div>
  )
}
