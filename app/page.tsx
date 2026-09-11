import Link from 'next/link'
import { ArrowRight, GraduationCap, Users, Calendar, BookOpen, ShoppingBag } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 selection:bg-indigo-500/30">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Campus Connect</span>
        </div>
        <Link 
          href="/auth" 
          className="px-6 py-2.5 text-sm font-medium bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-all duration-200"
        >
          Sign In
        </Link>
      </nav>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-24 pb-32">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-sm font-medium mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            Exclusive for VIT Students
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight">
            Your Campus Life,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
              All in One Place.
            </span>
          </h1>
          
          <p className="text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
            Connect with peers, trade items securely, find project collaborators, share notes, and discover campus events. Built exclusively for the VIT community.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <Link 
              href="/auth" 
              className="group flex items-center gap-2 px-8 py-4 bg-white text-black font-semibold rounded-full hover:scale-105 transition-all duration-300 shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:shadow-[0_0_60px_rgba(255,255,255,0.5)]"
            >
              Get Started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-32">
          <FeatureCard 
            icon={<ShoppingBag className="w-6 h-6 text-emerald-400" />}
            title="Marketplace"
            description="Buy and sell items securely within the campus community. Verified students only."
            gradient="from-emerald-500/20 to-transparent"
          />
          <FeatureCard 
            icon={<Users className="w-6 h-6 text-blue-400" />}
            title="Collaborator Finder"
            description="Find the perfect teammates for your next big project or hackathon."
            gradient="from-blue-500/20 to-transparent"
          />
          <FeatureCard 
            icon={<Calendar className="w-6 h-6 text-orange-400" />}
            title="Campus Events"
            description="Never miss out on workshops, fests, and club activities happening around."
            gradient="from-orange-500/20 to-transparent"
          />
        </div>
      </main>
    </div>
  )
}

function FeatureCard({ icon, title, description, gradient }: { icon: React.ReactNode, title: string, description: string, gradient: string }) {
  return (
    <div className="p-1 rounded-2xl bg-gradient-to-b from-white/10 to-transparent hover:from-white/20 transition-all duration-500 group cursor-default">
      <div className={`h-full bg-neutral-950/80 backdrop-blur-xl p-8 rounded-[14px] border border-white/5 group-hover:border-white/10 transition-colors relative overflow-hidden`}>
        <div className={`absolute top-0 left-0 w-full h-full bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
        <div className="relative z-10">
          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mb-6 border border-white/10 group-hover:scale-110 transition-transform duration-500">
            {icon}
          </div>
          <h3 className="text-xl font-semibold mb-3 text-white">{title}</h3>
          <p className="text-neutral-400 leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  )
}
