'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props {
  listingId: string
  imageUrl: string | null
  status: string
}

export function ListingActions({ listingId, imageUrl, status }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  const handleMarkSold = async () => {
    setLoading(true)
    const { error } = await supabase
      .from('marketplace_listings')
      .update({ status: status === 'sold' ? 'available' : 'sold' })
      .eq('id', listingId)
    setLoading(false)
    if (error) {
      console.error('Mark sold error:', error)
      alert('Failed to update: ' + error.message)
    } else {
      router.refresh()
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this listing? This cannot be undone.')) return
    setLoading(true)

    if (imageUrl) {
      // Extract storage path from image URL
      // Example URL: https://xxx.supabase.co/storage/v1/object/public/marketplace-images/USER_ID/FILE.jpg
      const match = imageUrl.match(/marketplace-images\/(.+)$/)
      if (match) {
        await supabase.storage.from('marketplace-images').remove([match[1]])
      }
    }

    const { error } = await supabase
      .from('marketplace_listings')
      .delete()
      .eq('id', listingId)

    setLoading(false)
    if (error) {
      console.error('Delete error:', error)
      alert('Failed to delete: ' + error.message)
    } else {
      router.push('/marketplace')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px' }}>
      {status === 'available' ? (
        <button
          onClick={handleMarkSold}
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px 16px',
            borderRadius: '6px',
            border: '1px solid #d8d8d5',
            background: 'transparent',
            color: '#37352f',
            fontSize: '15px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f5')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          Mark as Sold
        </button>
      ) : (
        <button
          onClick={handleMarkSold}
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px 16px',
            borderRadius: '6px',
            border: '1px solid #d8d8d5',
            background: 'transparent',
            color: '#37352f',
            fontSize: '15px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f5')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
        >
          Mark as Available
        </button>
      )}
      <button
        onClick={handleDelete}
        disabled={loading}
        style={{
          width: '100%',
          padding: '10px 16px',
          borderRadius: '6px',
          border: '1px solid #d8d8d5',
          background: 'transparent',
          color: '#eb5757',
          fontSize: '15px',
          fontWeight: 600,
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'background 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = '#f7f7f5')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        Delete
      </button>
    </div>
  )
}
