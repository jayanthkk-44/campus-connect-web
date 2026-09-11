import React from 'react'
import Link from 'next/link'
import { Flame, Sparkles, TrendingUp, Calendar, ShoppingBag, Users, BookOpen } from 'lucide-react'

export function CampusTrendingSidebar() {
  const trendingTopics = [
    { tag: '#Gravitas2026', posts: '142 posts', category: 'Tech Fest' },
    { tag: '#HackVIT', posts: '98 posts', category: 'Hackathon' },
    { tag: '#CAT2Exams', posts: '76 posts', category: 'Academics' },
    { tag: '#HostelNight', posts: '54 posts', category: 'Campus Life' },
  ]

  const quickLinks = [
    { name: 'Sell an Item', href: '/marketplace', icon: ShoppingBag, color: 'text-emerald-400' },
    { name: 'Find Team for Hackathon', href: '/collaborator', icon: Users, color: 'text-blue-400' },
    { name: 'Download Notes', href: '/notes', icon: BookOpen, color: 'text-amber-400' },
    { name: 'Upcoming Events', href: '/events', icon: Calendar, color: 'text-pink-400' },
  ]

  return (
    <div className="space-y-6">
      {/* Trending Topics Card */}
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center gap-2 mb-4 text-white font-semibold">
          <Flame className="w-5 h-5 text-amber-400" />
          <span>Trending in VIT</span>
        </div>
        <div className="space-y-3.5">
          {trendingTopics.map((topic) => (
            <div
              key={topic.tag}
              className="p-2.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-400">{topic.category}</span>
                <span className="text-[11px] text-neutral-500">{topic.posts}</span>
              </div>
              <p className="text-sm font-semibold text-neutral-200 group-hover:text-indigo-400 transition-colors mt-0.5">
                {topic.tag}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Access Card */}
      <div className="bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center gap-2 mb-4 text-white font-semibold">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <span>Quick Campus Actions</span>
        </div>
        <div className="space-y-2">
          {quickLinks.map((link) => {
            const Icon = link.icon
            return (
              <Link
                key={link.name}
                href={link.href}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors text-sm text-neutral-300 hover:text-white group"
              >
                <div className="p-2 rounded-lg bg-white/5 border border-white/5 group-hover:border-white/10 transition-colors">
                  <Icon className={`w-4 h-4 ${link.color}`} />
                </div>
                <span className="flex-1 font-medium">{link.name}</span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Campus Guidelines / Safety notice */}
      <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 text-xs text-neutral-400 leading-relaxed">
        <div className="flex items-center gap-1.5 text-indigo-400 font-semibold mb-1">
          <span>VIT Campus Guidelines</span>
        </div>
        Be respectful and supportive. Keep discussions relevant to campus life and academics.
      </div>
    </div>
  )
}
