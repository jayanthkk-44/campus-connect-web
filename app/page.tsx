import Link from 'next/link'
import { GraduationCap, Users, Calendar, BookOpen, ShoppingBag, Rss } from 'lucide-react'

export default function Home() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--notion-bg)',
        color: 'var(--notion-text-primary)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Navigation */}
      <nav
        style={{
          padding: '16px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--notion-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <GraduationCap style={{ width: '20px', height: '20px', color: 'var(--notion-text-primary)' }} />
          <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--notion-text-primary)' }}>Campus Connect</span>
        </div>
        <Link
          href="/auth"
          style={{
            fontSize: '14px',
            fontWeight: 500,
            color: 'var(--notion-text-secondary)',
            textDecoration: 'none',
            padding: '4px 8px',
            borderRadius: '6px',
          }}
        >
          Sign in
        </Link>
      </nav>

      {/* Hero Section */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 32px',
        }}
      >
        <div style={{ maxWidth: '560px', textAlign: 'center' }}>
          <h1
            style={{
              fontSize: '56px',
              fontWeight: 700,
              lineHeight: 1.15,
              color: 'var(--notion-text-primary)',
              marginBottom: '16px',
              letterSpacing: '-0.02em',
            }}
          >
            Campus Connect
          </h1>
          <p
            style={{
              fontSize: '18px',
              color: 'var(--notion-text-secondary)',
              lineHeight: 1.6,
              marginBottom: '36px',
              maxWidth: '400px',
              margin: '0 auto 36px',
            }}
          >
            A verified community for VIT students.
          </p>
          <Link
            href="/auth"
            style={{
              display: 'inline-block',
              padding: '8px 20px',
              background: 'var(--notion-blue)',
              color: '#fff',
              fontWeight: 500,
              fontSize: '14px',
              borderRadius: '6px',
              textDecoration: 'none',
            }}
          >
            Get Started
          </Link>
        </div>

        {/* Feature Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1px',
            maxWidth: '880px',
            width: '100%',
            marginTop: '80px',
            border: '1px solid var(--notion-border)',
            borderRadius: '6px',
            overflow: 'hidden',
            background: 'var(--notion-border)',
          }}
        >
          <FeatureCard
            icon={<Rss style={{ width: '18px', height: '18px', color: 'var(--notion-text-secondary)' }} />}
            title="Campus Feed"
            description="Recent posts from your campus."
          />
          <FeatureCard
            icon={<ShoppingBag style={{ width: '18px', height: '18px', color: 'var(--notion-text-secondary)' }} />}
            title="Marketplace"
            description="Buy and sell items within your campus."
          />
          <FeatureCard
            icon={<Users style={{ width: '18px', height: '18px', color: 'var(--notion-text-secondary)' }} />}
            title="Collaborators"
            description="Find classmates by skill or interest."
          />
          <FeatureCard
            icon={<BookOpen style={{ width: '18px', height: '18px', color: 'var(--notion-text-secondary)' }} />}
            title="Notes Hub"
            description="Shared notes and study materials, organized by subject."
          />
          <FeatureCard
            icon={<Calendar style={{ width: '18px', height: '18px', color: 'var(--notion-text-secondary)' }} />}
            title="Events"
            description="Events happening around campus."
          />
        </div>
      </main>

      <footer
        style={{
          padding: '16px 32px',
          borderTop: '1px solid var(--notion-border)',
          textAlign: 'center',
          fontSize: '12px',
          color: 'var(--notion-text-tertiary)',
        }}
      >
        For VIT students only — sign up with your @vitstudent.ac.in email.
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div
      style={{
        background: 'var(--notion-bg)',
        padding: '24px',
      }}
    >
      <div style={{ marginBottom: '10px' }}>{icon}</div>
      <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--notion-text-primary)', marginBottom: '6px' }}>{title}</h3>
      <p style={{ fontSize: '13px', color: 'var(--notion-text-secondary)', lineHeight: 1.5, margin: 0 }}>{description}</p>
    </div>
  )
}
