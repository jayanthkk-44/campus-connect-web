'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { GraduationCap, Loader2, Mail, Lock, User } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const router = useRouter()
  const supabase = createClient()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        router.push('/feed')
        router.refresh()
      } else {
        if (!email.toLowerCase().endsWith('@vitstudent.ac.in')) {
          setError('Please use your VIT email address (@vitstudent.ac.in) to sign up.')
          setLoading(false)
          return
        }
        const normalizedEmail = email.trim().toLowerCase()
if (
  !normalizedEmail.endsWith('@vitstudent.ac.in') &&
  !normalizedEmail.endsWith('@vit.ac.in')
) {
  throw new Error('Please sign up using your VIT email (@vitstudent.ac.in or @vit.ac.in).')
}
        const { error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName,
            },
          },
        })
        if (error) throw error
        setMessage('Check your email for the confirmation link.')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    display: 'block',
    width: '100%',
    padding: '8px 10px',
    border: '1px solid var(--notion-border-strong)',
    borderRadius: '4px',
    fontSize: '14px',
    color: 'var(--notion-text-primary)',
    background: '#fff',
    outline: 'none',
    lineHeight: 1.5,
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '13px',
    fontWeight: 500,
    color: 'var(--notion-text-secondary)',
    marginBottom: '6px',
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--notion-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 16px',
      }}
    >
      <div style={{ width: '100%', maxWidth: '380px' }}>
        {/* Icon + Title */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <GraduationCap
            style={{
              width: '48px',
              height: '48px',
              color: 'var(--notion-text-primary)',
              marginBottom: '16px',
              display: 'inline-block',
            }}
          />
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: 'var(--notion-text-primary)', margin: '0 0 6px' }}>
            {isLogin ? 'Sign in to Campus Connect' : 'Create your account'}
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--notion-text-secondary)', margin: 0 }}>
            {isLogin ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => { setIsLogin(!isLogin); setError(null); setMessage(null) }}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '14px',
                color: 'var(--notion-blue)',
                padding: 0,
              }}
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        {/* Form Card */}
        <div
          style={{
            background: '#fff',
            border: '1px solid var(--notion-border)',
            borderRadius: '6px',
            padding: '24px',
          }}
        >
          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!isLogin && (
              <div>
                <label style={labelStyle}>Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--notion-text-tertiary)' }} />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    style={{ ...inputStyle, paddingLeft: '32px' }}
                    placeholder="John Doe"
                  />
                </div>
              </div>
            )}

            <div>
              <label style={labelStyle}>VIT Email address</label>
              <div style={{ position: 'relative' }}>
                <Mail style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--notion-text-tertiary)' }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '32px' }}
                  placeholder="john.doe2023@vitstudent.ac.in"
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--notion-text-tertiary)' }} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: '32px' }}
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '4px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: 'var(--notion-red)',
                  fontSize: '13px',
                }}
              >
                {error}
              </div>
            )}

            {message && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '4px',
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: 'var(--notion-green)',
                  fontSize: '13px',
                }}
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '8px 12px',
                background: 'var(--notion-blue)',
                color: '#fff',
                fontWeight: 500,
                fontSize: '14px',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading && <Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />}
              {!loading && (isLogin ? 'Sign in' : 'Create account')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
