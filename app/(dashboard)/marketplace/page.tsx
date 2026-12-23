import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { MarketplaceClient } from '@/components/marketplace/MarketplaceClient'

export const dynamic = 'force-dynamic'
export const revalidate = 30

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

    listings = (rawListings || []).map((l: any) => ({
      ...l,
      profiles: Array.isArray(l.profiles) ? l.profiles[0] || null : l.profiles || null
    }))
  } catch (err) {
    console.error('Error loading marketplace listings:', err)
  }

  return (
    <div className="mx-auto w-full px-8 py-10 max-w-5xl">
      {/* Page Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold tracking-tight text-[color:var(--notion-text-primary)] mb-1 leading-tight">
            Marketplace
          </h1>
          <p className="text-[14px] text-[color:var(--notion-text-secondary)] mt-1 mb-0">
            Buy and sell items within your campus.
          </p>
        </div>
        {/* Create button rendered inside MarketplaceClient for modal access */}
      </div>
      <div className="border-t border-[color:var(--notion-border)] mb-8"></div>

      <MarketplaceClient initialListings={listings} currentUserId={user.id} />
    </div>
  )
}
