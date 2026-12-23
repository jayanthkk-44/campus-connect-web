import { redirect } from 'next/navigation'
import { ArrowLeft, CheckCircle2, ImageOff } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'
import { ListingActions } from './ListingActions'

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
        verified
      )
    `)
    .eq('id', resolvedParams.id)
    .single()

  if (error || !rawListing) {
    console.error('DEBUG FETCH RESULT:', { rawListing, error })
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
    <div className="min-h-screen bg-[#ebeae6] px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <Link href="/marketplace" className="inline-flex items-center gap-1 text-[14px] text-[#787774] hover:text-[#37352f] transition-colors mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>

        <div className="bg-white border border-[#d8d8d5] rounded-xl overflow-hidden flex flex-col md:flex-row">
          
          {/* Left Col - Image */}
          <div className="w-full md:w-1/2 aspect-square border-b md:border-b-0 md:border-r border-[#d8d8d5] bg-[#f7f7f5] relative flex items-center justify-center">
            {listing.status === 'sold' && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center">
                <span className="px-6 py-2 bg-white border border-[#d8d8d5] rounded-full text-[#37352f] text-lg font-bold tracking-widest shadow-sm rotate-[-15deg]">
                  SOLD
                </span>
              </div>
            )}
            
            {listing.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img 
                src={listing.image_url} 
                alt={listing.title} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center">
                <ImageOff className="w-12 h-12 text-[#9b9a97]" />
                <span className="text-[14px] text-[#787774] mt-2">No image provided</span>
              </div>
            )}
          </div>

          {/* Right Col - Details */}
          <div className="w-full md:w-1/2 p-8 flex flex-col">
            <div className="inline-block bg-[#f7f7f5] border border-[#e9e9e7] rounded-full px-3 py-1 text-[12px] font-medium text-[#787774] mb-3 w-fit">
              {listing.category}
            </div>
            
            <h1 className="text-[28px] font-bold text-[#37352f] leading-[1.2] mb-3">
              {listing.title}
            </h1>
            
            <div className="text-[24px] font-semibold text-[#37352f] mb-6">
              ₹ {listing.price.toLocaleString('en-IN')}
            </div>
            
            <div className="mb-6">
              <div className="text-[13px] font-medium text-[#787774] uppercase tracking-[0.05em] mb-1.5">Description</div>
              <div className="text-[15px] text-[#37352f] leading-[1.6] whitespace-pre-wrap">
                {listing.description}
              </div>
            </div>

            <hr className="border-t border-[#e9e9e7] my-6" />

            <div>
              <div className="text-[13px] font-medium text-[#787774] uppercase tracking-[0.05em] mb-2">Seller</div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#e7f1fb] text-[#2383e2] flex items-center justify-center shrink-0 overflow-hidden font-semibold">
                  {author?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={author.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    authorName.substring(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[15px] font-semibold text-[#37352f]">{authorName}</span>
                    {isVerified && <CheckCircle2 className="w-4 h-4 text-[#2383e2]" />}
                  </div>
                  <div className="text-[13px] text-[#787774]">
                    Listed {formatRelativeTime(listing.created_at)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-6">
              {!isOwner && listing.status === 'available' && (
                <Link 
                  href={`/chat/${listing.user_id}`}
                  className="w-full block text-center bg-[#2383e2] hover:bg-[#1a75d1] text-white font-semibold text-[15px] py-2.5 px-4 rounded-md transition-colors"
                >
                  Message Seller
                </Link>
              )}

              {isOwner && (
                <ListingActions 
                  listingId={listing.id} 
                  imageUrl={listing.image_url} 
                  status={listing.status} 
                />
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
