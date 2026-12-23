'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Trash2, CheckSquare, Loader2, IndianRupee } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { MarketplaceListingWithAuthor } from '@/lib/types'
import { formatRelativeTime } from '@/lib/utils'

interface ListingCardProps {
  listing: MarketplaceListingWithAuthor
  currentUserId: string
  onDeleteSuccess?: (id: string) => void
  onUpdateSuccess?: (updatedListing: MarketplaceListingWithAuthor) => void
}

export function ListingCard({ listing, currentUserId, onDeleteSuccess, onUpdateSuccess }: ListingCardProps) {
  const router = useRouter()
  const supabase = createClient()
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  const isOwner = currentUserId === listing.user_id
  const author = listing.profiles
  const authorName = author?.full_name || 'Anonymous'
  const isVerified = author?.verified ?? false

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!confirm('Are you sure you want to delete this listing?')) return

    setIsDeleting(true)
    try {
      if (listing.image_url) {
        try {
          const url = new URL(listing.image_url)
          const pathParts = url.pathname.split('marketplace-images/')
          if (pathParts.length > 1) {
            const storagePath = decodeURIComponent(pathParts[1])
            await supabase.storage.from('marketplace-images').remove([storagePath])
          }
        } catch (e) {
          console.warn('Storage cleanup error:', e)
        }
      }

      const { error } = await supabase.from('marketplace_listings').delete().eq('id', listing.id)
      if (error) throw error

      if (onDeleteSuccess) {
        onDeleteSuccess(listing.id)
      } else {
        router.refresh()
      }
    } catch (err) {
      console.error('Delete error:', err)
      alert('Failed to delete listing')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleMarkAsSold = async (e: React.MouseEvent) => {
    e.preventDefault()
    setIsUpdating(true)
    try {
      const { data, error } = await supabase
        .from('marketplace_listings')
        .update({ status: 'sold' })
        .eq('id', listing.id)
        .select(`*, profiles:user_id (id, full_name, avatar_url, verified)`)
        .single()

      if (error) throw error

      const updatedListing = {
        ...data,
        profiles: Array.isArray(data.profiles) ? data.profiles[0] : data.profiles
      } as MarketplaceListingWithAuthor

      if (onUpdateSuccess) {
        onUpdateSuccess(updatedListing)
      } else {
        router.refresh()
      }
    } catch (err) {
      console.error('Update error:', err)
      alert('Failed to update listing')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Link href={`/marketplace/${listing.id}`} style={{ textDecoration: 'none', display: 'block' }}>
      <div
        style={{ position: 'relative', border: '1px solid var(--notion-border)', borderRadius: '8px', overflow: 'hidden', background: '#fff' }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '0.95'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
      >
        {/* Sold Overlay */}
        {listing.status === 'sold' && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.7)', zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <span style={{ padding: '4px 12px', border: '1px solid var(--notion-border-strong)', borderRadius: '4px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--notion-text-secondary)', background: '#fff', transform: 'rotate(-10deg)', display: 'inline-block' }}>
              SOLD
            </span>
          </div>
        )}

        {/* Image */}
        <div
          style={{
            aspectRatio: '4 / 3',
            background: 'var(--notion-bg-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {listing.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.image_url}
              alt={listing.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <span style={{ fontSize: '13px', color: 'var(--notion-text-tertiary)' }}>No Image</span>
          )}
          {/* Category badge */}
          <div style={{ position: 'absolute', top: '8px', left: '8px', padding: '2px 8px', background: 'rgba(255,255,255,0.9)', border: '1px solid var(--notion-border)', borderRadius: '4px', fontSize: '11px', fontWeight: 500, color: 'var(--notion-text-secondary)' }}>
            {listing.category}
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--notion-text-primary)', margin: '0 0 4px', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
            {listing.title}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
            <IndianRupee style={{ width: '13px', height: '13px', color: 'var(--notion-text-secondary)' }} />
            <span style={{ fontSize: '14px', color: 'var(--notion-text-secondary)' }}>{listing.price.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ fontSize: '12px', color: 'var(--notion-text-tertiary)' }}>{authorName}</span>
            {isVerified && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '1px 6px', background: 'var(--notion-blue-light)', color: 'var(--notion-blue)', borderRadius: '99px', fontSize: '11px', fontWeight: 500 }}>
                <CheckCircle2 style={{ width: '10px', height: '10px' }} />
                VITian
              </span>
            )}
          </div>
        </div>

        {/* Owner actions */}
        {isOwner && listing.status === 'available' && (
          <div style={{ position: 'absolute', top: '8px', right: '8px', display: 'flex', gap: '4px', zIndex: 10 }}>
            <button
              onClick={handleMarkAsSold}
              disabled={isUpdating}
              title="Mark as Sold"
              style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.9)', border: '1px solid var(--notion-border)', borderRadius: '4px', cursor: 'pointer' }}
            >
              {isUpdating ? <Loader2 style={{ width: '13px', height: '13px', animation: 'spin 1s linear infinite' }} /> : <CheckSquare style={{ width: '13px', height: '13px', color: 'var(--notion-text-secondary)' }} />}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete Listing"
              style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.9)', border: '1px solid var(--notion-border)', borderRadius: '4px', cursor: 'pointer' }}
            >
              {isDeleting ? <Loader2 style={{ width: '13px', height: '13px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '13px', height: '13px', color: 'var(--notion-red)' }} />}
            </button>
          </div>
        )}
        {isOwner && listing.status === 'sold' && (
          <div style={{ position: 'absolute', top: '8px', right: '8px', zIndex: 10 }}>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              title="Delete Listing"
              style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.9)', border: '1px solid var(--notion-border)', borderRadius: '4px', cursor: 'pointer' }}
            >
              {isDeleting ? <Loader2 style={{ width: '13px', height: '13px', animation: 'spin 1s linear infinite' }} /> : <Trash2 style={{ width: '13px', height: '13px', color: 'var(--notion-red)' }} />}
            </button>
          </div>
        )}
      </div>
    </Link>
  )
}
