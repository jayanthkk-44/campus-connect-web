'use client'

import React, { useState, useMemo } from 'react'
import { Search, Plus, Filter, ShoppingBag } from 'lucide-react'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { ListingCard } from './ListingCard'
import { CreateListingModal } from './CreateListingModal'

interface MarketplaceClientProps {
  initialListings: MarketplaceListingWithAuthor[]
  currentUserId: string
}

const CATEGORIES = ['All', 'Textbooks', 'Dorm Goods', 'Electronics', 'Clothing', 'Sports', 'Other']

export function MarketplaceClient({ initialListings, currentUserId }: MarketplaceClientProps) {
  const [listings, setListings] = useState<MarketplaceListingWithAuthor[]>(initialListings)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [isModalOpen, setIsModalOpen] = useState(false)

  // Sync state if initialListings change (e.g. on navigation or revalidation)
  React.useEffect(() => {
    setListings(initialListings)
  }, [initialListings])

  const filteredListings = useMemo(() => {
    return listings.filter(listing => {
      const matchesSearch = listing.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            listing.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = selectedCategory === 'All' || listing.category === selectedCategory
      
      return matchesSearch && matchesCategory
    })
  }, [listings, searchQuery, selectedCategory])

  const handleDeleteSuccess = (id: string) => {
    setListings(prev => prev.filter(l => l.id !== id))
  }

  const handleUpdateSuccess = (updatedListing: MarketplaceListingWithAuthor) => {
    setListings(prev => prev.map(l => l.id === updatedListing.id ? updatedListing : l))
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Search & Actions */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-xl">
        
        {/* Search */}
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-neutral-500" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items, books, electronics..."
            className="block w-full pl-10 pr-3 py-2.5 border border-white/10 rounded-xl leading-5 bg-neutral-950 text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors sm:text-sm"
          />
        </div>

        {/* Actions & Filters */}
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
          <div className="flex items-center gap-1.5 p-1 bg-neutral-950 border border-white/10 rounded-xl shrink-0">
            {CATEGORIES.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === category 
                    ? 'bg-white/10 text-white' 
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold shadow-lg shadow-emerald-600/20 transition-all shrink-0 ml-auto md:ml-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Sell Item</span>
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredListings.map(listing => (
            <ListingCard 
              key={listing.id} 
              listing={listing} 
              currentUserId={currentUserId}
              onDeleteSuccess={handleDeleteSuccess}
              onUpdateSuccess={handleUpdateSuccess}
            />
          ))}
        </div>
      ) : (
        <div className="bg-neutral-900/30 backdrop-blur-xl border border-white/10 rounded-2xl p-12 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-400 shadow-lg">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="max-w-sm mx-auto">
            <h3 className="text-lg font-semibold text-white">No listings found</h3>
            <p className="text-neutral-400 text-sm mt-1">
              {searchQuery || selectedCategory !== 'All' 
                ? "We couldn't find any items matching your search or filter criteria." 
                : "The marketplace is empty right now. Be the first to list an item!"}
            </p>
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                className="mt-4 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal */}
      <CreateListingModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        userId={currentUserId}
      />
    </div>
  )
}
