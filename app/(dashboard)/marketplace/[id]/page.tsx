import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { ArrowLeft, CheckCircle2, User, Calendar, MessageSquare, IndianRupee } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface MarketplaceDetailPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function MarketplaceDetailPage({ params }: MarketplaceDetailPageProps) {
  const resolvedParams = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  // Fetch listing details
  const { data: rawListing, error } = await supabase
    .from('marketplace_listings')
    .select(`
      *,
      profiles:user_id (
        id,
        full_name,
        avatar_url,
        verified,
        branch,
        graduation_year
      )
    `)
    .eq('id', resolvedParams.id)
    .single()

  if (error || !rawListing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Listing not found</h2>
        <p className="text-neutral-400 mb-6">The item you are looking for does not exist or has been removed.</p>
        <Link href="/marketplace" className="text-indigo-400 hover:text-indigo-300 font-medium">
          ← Back to Marketplace
        </Link>
      </div>
    )
  }

  const listing: MarketplaceListingWithAuthor = {
    ...rawListing,
    profiles: Array.isArray(rawListing.profiles) ? rawListing.profiles[0] : rawListing.profiles
  }

  const author = listing.profiles
  const authorName = author?.full_name || 'Anonymous'
  const isVerified = author?.verified ?? false
  const isOwner = user.id === listing.user_id

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      <Link href="/marketplace" className="inline-flex items-center gap-2 text-sm text-neutral-400 hover:text-white transition-colors mb-6 group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to listings
      </Link>

      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-0">
          
          {/* Left Col - Image */}
          <div className="lg:col-span-3 bg-neutral-950 border-b md:border-b-0 md:border-r border-white/10 relative min-h-[300px] flex items-center justify-center">
            {listing.status === 'sold' && (
              <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-sm z-10 flex items-center justify-center">
                <span className="px-6 py-3 bg-neutral-900 border border-neutral-700 rounded-full text-neutral-300 text-xl font-bold uppercase tracking-widest shadow-2xl rotate-[-15deg]">
                  Sold
                </span>
              </div>
            )}
            
            {listing.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={listing.image_url} 
                alt={listing.title} 
                className="w-full h-full object-contain max-h-[600px]"
              />
            ) : (
              <div className="text-neutral-600 flex flex-col items-center justify-center">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-3">
                  <span className="text-2xl font-bold text-neutral-500">?</span>
                </div>
                <span>No Image Provided</span>
              </div>
            )}
          </div>

          {/* Right Col - Details */}
          <div className="lg:col-span-2 p-6 md:p-8 flex flex-col">
            <div className="mb-6">
              <div className="inline-block px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-xs font-semibold text-neutral-300 mb-3">
                {listing.category}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight mb-4">
                {listing.title}
              </h1>
              <div className="flex items-center text-emerald-400 font-bold text-3xl mb-6 bg-emerald-500/10 w-fit px-4 py-2 rounded-xl border border-emerald-500/20">
                <IndianRupee className="w-7 h-7" />
                <span>{listing.price.toLocaleString('en-IN')}</span>
              </div>
              
              <div className="prose prose-invert prose-sm max-w-none text-neutral-300 whitespace-pre-wrap leading-relaxed">
                {listing.description}
              </div>
            </div>

            <div className="mt-auto pt-6 border-t border-white/10 space-y-4">
              <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider">Seller Information</h3>
              
              <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10">
                  {author?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={author.avatar_url} alt="" className="w-full h-full object-cover rounded-xl" />
                  ) : (
                    <User className="w-6 h-6 text-indigo-300" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="font-semibold text-white truncate text-base">{authorName}</span>
                    {isVerified && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-neutral-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Listed {formatRelativeTime(listing.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              {!isOwner && listing.status === 'available' && (
                <Link 
                  href={`/chat?user=${listing.user_id}`}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all shadow-lg shadow-indigo-600/20"
                >
                  <MessageSquare className="w-5 h-5" />
                  Message Seller
                </Link>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
