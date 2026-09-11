import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Profile } from '@/lib/types'
import { CheckCircle2, GraduationCap, Calendar, MessageSquare, ArrowLeft, ShieldCheck } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface PublicProfilePageProps {
  params: Promise<{
    id: string
  }>
}

export default async function PublicProfilePage({ params }: PublicProfilePageProps) {
  const resolvedParams = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // If trying to view own profile through ID, redirect to main profile route
  if (user.id === resolvedParams.id) {
    redirect('/profile')
  }

  let profile: Profile | null = null
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', resolvedParams.id)
      .single()
      
    if (error) throw error
    profile = data
  } catch (e) {
    console.error('Error fetching public profile:', e)
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Student Not Found</h2>
        <p className="text-neutral-400 mb-6">The profile you are looking for does not exist or has been removed.</p>
        <Link href="/collaborator" className="text-indigo-400 hover:text-indigo-300 font-medium">
          ← Back to Directory
        </Link>
      </div>
    )
  }

  const displayName = profile.full_name || 'Anonymous Student'
  const isVerified = profile.verified
  const skills = profile.skills || []

  const initials = displayName
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      <Link href="/collaborator" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition-colors mb-6 group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to directory
      </Link>

      {/* Profile Header Card */}
      <div className="bg-neutral-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden mb-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          {/* Avatar */}
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-gradient-to-tr from-indigo-600 to-violet-500 border-4 border-neutral-900 flex items-center justify-center text-3xl sm:text-4xl font-extrabold text-white shadow-2xl shrink-0">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="w-full h-full object-cover rounded-[1.3rem]"
              />
            ) : (
              initials
            )}
          </div>

          {/* Details */}
          <div className="flex-1 text-center sm:text-left space-y-4 pt-2">
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mb-1">
                <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                  {displayName}
                </h1>
                {isVerified ? (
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

              {profile.bio && (
                <p className="text-neutral-300 text-sm sm:text-base mt-3 max-w-2xl leading-relaxed">
                  {profile.bio}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
              <Link
                href={`/chat?user=${profile.id}`}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all shadow-lg shadow-indigo-600/20"
              >
                <MessageSquare className="w-4 h-4" />
                Message
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info Sidebar */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-neutral-900/40 border border-white/10 backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-4">Academic Info</h3>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400 shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-neutral-500 font-medium mb-0.5">Branch / Degree</div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {profile.branch || 'Not specified'}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400 shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-neutral-500 font-medium mb-0.5">Graduation Year</div>
                  <div className="text-sm font-semibold text-white leading-snug">
                    {profile.graduation_year || 'Not specified'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Skills Main Area */}
        <div className="md:col-span-2 space-y-6">
          <div className="p-6 rounded-2xl bg-neutral-900/40 border border-white/10 backdrop-blur-xl h-full">
            <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-5">Skills & Interests</h3>
            
            {skills.length > 0 ? (
              <div className="flex flex-wrap gap-2.5">
                {skills.map((skill, idx) => (
                  <span 
                    key={idx} 
                    className="px-3.5 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm font-medium text-neutral-200 hover:bg-white/10 transition-colors cursor-default"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-neutral-500 text-sm">This student hasn&apos;t added any skills yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
