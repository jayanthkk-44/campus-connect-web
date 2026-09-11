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
    // Only fetch verified users for the directory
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Top Banner / Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <span>Collaborator Finder</span>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full">
            Network
          </span>
        </h1>
        <p className="text-neutral-400 text-sm mt-0.5 max-w-2xl leading-relaxed">
          Discover verified VIT students, find perfect teammates for hackathons, and connect with peers sharing your technical interests and skills.
        </p>
      </div>

      <CollaboratorClient initialProfiles={profiles} currentUserId={user.id} />
    </div>
  )
}
