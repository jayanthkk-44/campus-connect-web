'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  GraduationCap,
  Rss,
  ShoppingBag,
  Users,
  BookOpen,
  Calendar,
  MessageSquare,
  User,
  LogOut,
  CheckCircle2,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Profile } from '@/lib/types'
import { useUnreadCount } from '@/hooks/useUnreadCount'

interface DashboardShellProps {
  children: React.ReactNode
  user: {
    id: string
    email?: string
    user_metadata?: {
      full_name?: string
      avatar_url?: string
    }
  }
  profile: Profile | null
}

const NAV_ITEMS = [
  { name: 'Campus Feed', href: '/feed', icon: Rss },
  { name: 'Marketplace', href: '/marketplace', icon: ShoppingBag },
  { name: 'Collaborators', href: '/collaborator', icon: Users },
  { name: 'Notes Hub', href: '/notes', icon: BookOpen },
  { name: 'Events', href: '/events', icon: Calendar },
  { name: 'Messages', href: '/chat', icon: MessageSquare },
  { name: 'Profile', href: '/profile', icon: User },
]

export function DashboardShell({ children, user, profile }: DashboardShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [mounted, setMounted] = useState(false)
  const supabase = createClient()
  const unreadCount = useUnreadCount(user?.id || null)

  useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (hydrated) localStorage.setItem('sidebar-collapsed', String(collapsed))
  }, [collapsed, hydrated])

  const toggleSidebar = () => {
    setCollapsed(!collapsed)
  }

  const displayName = profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student'
  const isVerified = profile?.verified ?? false

  const handleSignOut = async () => {
    try {
      setSigningOut(true)
      await supabase.auth.signOut()
      router.push('/auth')
      router.refresh()
    } catch (err) {
      console.error('Sign out error:', err)
      setSigningOut(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase()
  }

  // Prevent flash of expanded sidebar on first render if stored as collapsed
  // By avoiding transition until mounted, or forcing a width.
  const sidebarWidth = collapsed ? '64px' : '240px'

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ background: '#ebeae6', color: '#37352f' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex flex-col shrink-0 sticky top-0 z-40"
        style={{ 
          width: mounted ? sidebarWidth : '240px', 
          minHeight: '100vh',
          background: '#ffffff', 
          borderRight: '1px solid #d8d8d5',
          transition: mounted ? 'width 200ms ease' : 'none'
        }}
      >
        {/* Brand Header & Toggle */}
        <div style={{ padding: collapsed ? '16px 8px 8px' : '16px 12px 8px', borderBottom: '1px solid #d8d8d5', display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', flexDirection: collapsed ? 'column' : 'row', gap: collapsed ? '12px' : '0' }}>
          <Link href="/feed" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', justifyContent: 'center' }}>
            <GraduationCap style={{ width: '24px', height: '24px', color: '#37352f', flexShrink: 0 }} />
            {!collapsed && (
              <span style={{ fontWeight: 600, fontSize: '15px', color: '#37352f', whiteSpace: 'nowrap' }}>
                Campus Connect
              </span>
            )}
          </Link>
          <button
            onClick={toggleSidebar}
            style={{
              width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#787774', flexShrink: 0
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f7f7f5'; e.currentTarget.style.color = '#37352f' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#787774' }}
          >
            {collapsed ? <PanelLeftOpen style={{ width: '18px', height: '18px' }} /> : <PanelLeftClose style={{ width: '18px', height: '18px' }} />}
          </button>
        </div>

        {/* Navigation Links */}
        <div style={{ padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.name : undefined}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: collapsed ? '10px' : '8px 12px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#37352f' : '#787774',
                  background: isActive ? '#f7f7f5' : 'transparent',
                  textDecoration: 'none',
                  transition: 'background 0.1s',
                  justifyContent: collapsed ? 'center' : 'flex-start'
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#f7f7f5' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
              >
                <Icon style={{ width: '18px', height: '18px', color: isActive ? '#37352f' : '#787774', flexShrink: 0 }} />
                {!collapsed && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 1, minWidth: 0 }}>
                    <span style={{ whiteSpace: 'nowrap' }}>{item.name}</span>
                    {item.name === 'Messages' && unreadCount > 0 && (
                      <span style={{
                        background: '#eb5757', color: '#ffffff', borderRadius: '9999px',
                        minWidth: '18px', height: '18px', fontSize: '11px', fontWeight: 600,
                        padding: '0 6px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </div>
                )}
                {collapsed && item.name === 'Messages' && unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: '4px', right: '4px',
                    background: '#eb5757', color: '#ffffff', borderRadius: '9999px',
                    minWidth: '16px', height: '16px', fontSize: '10px', fontWeight: 600,
                    padding: '0 4px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }}></div>

        {/* User Footer */}
        <div style={{ borderTop: '1px solid #d8d8d5', padding: collapsed ? '12px 0' : '12px', display: 'flex', flexDirection: collapsed ? 'column' : 'row', alignItems: 'center', gap: collapsed ? '12px' : '10px' }}>
          {/* Avatar */}
          <div
            title={collapsed ? displayName : undefined}
            style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: '#f7f7f5',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700, color: '#787774',
              overflow: 'hidden', flexShrink: 0, border: '1px solid #e9e9e7'
            }}
          >
            {profile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              getInitials(displayName)
            )}
          </div>

          {/* Text container */}
          {!collapsed && (
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#37352f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {displayName}
                </span>
                {isVerified && (
                  <CheckCircle2 style={{ width: '12px', height: '12px', color: '#2383e2', flexShrink: 0 }} />
                )}
              </div>
              <p style={{ fontSize: '11px', color: '#787774', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0, lineHeight: 1.2 }}>
                {user.email}
              </p>
            </div>
          )}

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign Out"
            style={{ 
              width: '32px', height: '32px', borderRadius: '6px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#787774', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f7f7f5'; e.currentTarget.style.color = '#37352f' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#787774' }}
          >
            <LogOut style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className="flex md:hidden sticky top-0 z-40 items-center justify-between"
        style={{ background: '#ffffff', borderBottom: '1px solid #d8d8d5', padding: '12px 16px' }}
      >
        <Link href="/feed" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
          <GraduationCap style={{ width: '18px', height: '18px', color: '#37352f' }} />
          <span style={{ fontWeight: 600, fontSize: '15px', color: '#37352f' }}>Campus Connect</span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{ padding: '6px', borderRadius: '6px', border: '1px solid #d8d8d5', background: 'transparent', cursor: 'pointer', color: '#787774' }}
        >
          {mobileMenuOpen ? <X style={{ width: '18px', height: '18px' }} /> : <Menu style={{ width: '18px', height: '18px' }} />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 overflow-y-auto"
          style={{ top: '57px', background: '#ffffff', padding: '8px' }}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#37352f' : '#787774',
                  background: isActive ? '#f7f7f5' : 'transparent',
                  textDecoration: 'none',
                  marginBottom: '2px',
                }}
              >
                <Icon style={{ width: '16px', height: '16px', color: isActive ? '#37352f' : '#787774' }} />
                <span>{item.name}</span>
              </Link>
            )
          })}

          <div style={{ borderTop: '1px solid #d8d8d5', marginTop: '12px', paddingTop: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#f7f7f5', border: '1px solid #e9e9e7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: '#787774', overflow: 'hidden', flexShrink: 0 }}>
                {getInitials(displayName)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#37352f' }}>{displayName}</div>
                <div style={{ fontSize: '12px', color: '#787774' }}>{user.email}</div>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '6px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#d9534f', fontSize: '14px', fontWeight: 600 }}
            >
              <LogOut style={{ width: '16px', height: '16px' }} />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#ebeae6]">
        <main className="flex-1 flex flex-col overflow-x-hidden pb-20 md:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="flex md:hidden fixed bottom-0 left-0 right-0 z-30 justify-around items-center"
        style={{ background: '#ffffff', borderTop: '1px solid #d8d8d5', padding: '8px 16px' }}
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
                padding: '4px 8px', borderRadius: '6px', textDecoration: 'none',
                fontSize: '10px', fontWeight: 600,
                color: isActive ? '#37352f' : '#787774',
              }}
            >
              <div style={{ position: 'relative' }}>
                <Icon style={{ width: '20px', height: '20px' }} />
                {item.name === 'Messages' && unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: '-4px', right: '-8px',
                    background: '#eb5757', color: '#ffffff', borderRadius: '9999px',
                    minWidth: '16px', height: '16px', fontSize: '10px', fontWeight: 600,
                    padding: '0 4px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
              <span style={{ maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name.split(' ')[0]}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
