import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { MarketplaceClient } from '@/components/marketplace/MarketplaceClient'

export const dynamic = 'force-dynamic'

export default async function MarketplacePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth')
  }

  let listings: MarketplaceListingWithAuthor[] = []
  
  try {
    const { data: rawListings, error } = await supabase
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
      .order('created_at', { ascending: false })

    if (error) throw error
    
    // Map profiles handling array/single object
    listings = (rawListings || []).map((l: any) => ({
      ...l,
      profiles: Array.isArray(l.profiles) ? l.profiles[0] || null : l.profiles || null
    }))
  } catch (err) {
    console.error('Error loading marketplace listings:', err)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-8">
      {/* Top Banner / Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
          <span>Campus Marketplace</span>
          <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
            Buy & Sell
          </span>
        </h1>
        <p className="text-neutral-400 text-sm mt-0.5 max-w-2xl">
          Buy and sell used books, electronics, hostel essentials, and more directly with fellow VITians securely on campus.
        </p>
      </div>

      <MarketplaceClient initialListings={listings} currentUserId={user.id} />
    </div>
  )
}
