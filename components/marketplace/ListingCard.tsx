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
        .select(`
          *,
          profiles:user_id (id, full_name, avatar_url, verified)
        `)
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
    <Link href={`/marketplace/${listing.id}`} className="group block">
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl hover:border-white/20 hover:bg-neutral-900/60 transition-all h-full flex flex-col relative">
        
        {/* Status Overlay */}
        {listing.status === 'sold' && (
          <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-[2px] z-10 flex items-center justify-center">
            <span className="px-4 py-2 bg-neutral-900 border border-neutral-700 rounded-full text-neutral-300 font-bold uppercase tracking-widest shadow-2xl rotate-[-15deg]">
              Sold
            </span>
          </div>
        )}

        {/* Image */}
        <div className="relative aspect-[4/3] bg-neutral-950 border-b border-white/10 flex items-center justify-center overflow-hidden">
          {listing.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img 
              src={listing.image_url} 
              alt={listing.title} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <span className="text-neutral-600 text-sm">No Image</span>
          )}
          <div className="absolute top-3 left-3 px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-xs font-semibold text-white border border-white/10 shadow-sm">
            {listing.category}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex justify-between items-start gap-2 mb-2">
            <h3 className="font-bold text-lg text-white line-clamp-2 leading-tight group-hover:text-indigo-400 transition-colors">
              {listing.title}
            </h3>
            <div className="flex items-center text-emerald-400 font-bold bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20 shrink-0">
              <IndianRupee className="w-3.5 h-3.5" />
              <span>{listing.price.toLocaleString('en-IN')}</span>
            </div>
          </div>
          
          <p className="text-sm text-neutral-400 line-clamp-2 mb-4 flex-1">
            {listing.description}
          </p>
          
          <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center shrink-0 border border-white/10">
                {author?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={author.avatar_url} alt="" className="w-full h-full object-cover rounded-md" />
                ) : (
                  <span className="text-[10px] text-indigo-300 font-bold">{authorName.charAt(0)}</span>
                )}
              </div>
              <div className="min-w-0 flex items-center gap-1">
                <span className="text-xs font-medium text-neutral-300 truncate">{authorName}</span>
                {isVerified && <CheckCircle2 className="w-3 h-3 text-sky-400 shrink-0" />}
              </div>
            </div>
            
            <span className="text-[10px] text-neutral-500 shrink-0 ml-2">
              {formatRelativeTime(listing.created_at)}
            </span>
          </div>
        </div>

        {/* Actions for Owner */}
        {isOwner && listing.status === 'available' && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
            <button
              onClick={handleMarkAsSold}
              disabled={isUpdating}
              className="p-1.5 bg-neutral-900/80 hover:bg-emerald-500 text-white rounded-lg backdrop-blur-md border border-white/20 transition-all shadow-lg flex items-center justify-center group/btn"
              title="Mark as Sold"
            >
              {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckSquare className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />}
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 bg-neutral-900/80 hover:bg-red-500 text-white rounded-lg backdrop-blur-md border border-white/20 transition-all shadow-lg flex items-center justify-center group/btn"
              title="Delete Listing"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />}
            </button>
          </div>
        )}
        
        {/* Actions for Owner when Sold */}
        {isOwner && listing.status === 'sold' && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 bg-neutral-900 hover:bg-red-500 text-neutral-300 hover:text-white rounded-lg border border-neutral-700 transition-all shadow-lg flex items-center justify-center"
              title="Delete Listing"
            >
              {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          </div>
        )}

      </div>
    </Link>
  )
}
