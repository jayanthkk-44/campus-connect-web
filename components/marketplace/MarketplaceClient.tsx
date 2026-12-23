'use client'

import React, { useState, useMemo } from 'react'
import { Search, Plus, ShoppingBag, IndianRupee } from 'lucide-react'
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

  React.useEffect(() => {
    setListings(initialListings)
  }, [initialListings])

  const filteredListings = useMemo(() => {
    return listings.filter(listing => {
      const matchesSearch =
        listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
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
    <div>
      {/* Top bar: search + create button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1', minWidth: '180px', maxWidth: '280px' }}>
          <Search style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--notion-text-tertiary)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search items..."
            style={{
              width: '100%',
              paddingLeft: '32px',
              paddingRight: '10px',
              paddingTop: '7px',
              paddingBottom: '7px',
              border: '1px solid var(--notion-border-strong)',
              borderRadius: '6px',
              fontSize: '14px',
              color: 'var(--notion-text-primary)',
              background: '#fff',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ flex: 1 }} />

        {/* Create Listing button */}
        <button
          onClick={() => setIsModalOpen(true)}
          id="create-listing-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            background: 'var(--notion-blue)',
            color: '#fff',
            fontWeight: 500,
            fontSize: '14px',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Plus style={{ width: '15px', height: '15px' }} />
          <span>Create Listing</span>
        </button>
      </div>

      {/* Category tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0',
          borderBottom: '1px solid var(--notion-border)',
          marginBottom: '24px',
          overflowX: 'auto',
        }}
        className="scrollbar-hide"
      >
        {CATEGORIES.map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            style={{
              padding: '8px 14px',
              fontSize: '14px',
              fontWeight: 500,
              background: 'transparent',
              border: 'none',
              borderBottom: selectedCategory === category ? '2px solid var(--notion-text-primary)' : '2px solid transparent',
              color: selectedCategory === category ? 'var(--notion-text-primary)' : 'var(--notion-text-secondary)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              marginBottom: '-1px',
            }}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Results Grid */}
      {filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
        <div style={{ textAlign: 'center', padding: '64px 0' }}>
          <ShoppingBag style={{ width: '32px', height: '32px', color: 'var(--notion-text-tertiary)', marginBottom: '12px', display: 'inline-block' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>
            {searchQuery || selectedCategory !== 'All' ? 'No listings match your search' : 'No listings yet'}
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', maxWidth: '400px', margin: '0 auto 16px' }}>
            {searchQuery || selectedCategory !== 'All'
              ? 'Try a different search or category.'
              : 'Be the first to list an item.'}
          </p>
          {(searchQuery || selectedCategory !== 'All') && (
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('All') }}
              style={{ padding: '6px 12px', background: 'transparent', border: '1px solid var(--notion-border-strong)', borderRadius: '6px', fontSize: '14px', fontWeight: 500, cursor: 'pointer', color: 'var(--notion-text-primary)' }}
            >
              Clear Filters
            </button>
          )}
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
