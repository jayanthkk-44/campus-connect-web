# Campus Connect

A full-stack student community platform built for VIT students featuring a real-time feed, campus marketplace, collaborator finder, study notes repository, events tracker, and live chat.

**Live Demo:** https://campus-connect-web-livid.vercel.app

### Demo Account (for reviewers)
- **Email:** `demo@vitstudent.ac.in` *(replace with the exact demo email you created)*
- **Password:** `CampusDemo@2026` *(replace with your demo password)*

> **Note:** New account signups are restricted to `@vitstudent.ac.in` / `@vit.ac.in` emails. Use the demo credentials above to explore the platform without a VIT email.

## Features
- **Campus Feed** — Create posts, like (synced via PostgreSQL trigger), and engage with campus updates.
- **Marketplace** — Buy and sell items with category filtering and listing management.
- **Events Tracker** — Discover upcoming campus events with timezone-accurate scheduling.
- **Collaborator Finder** — Connect with students by skills and interests for hackathons and projects.
- **Study Notes** — Upload and browse subject-wise study materials.
- **Real-Time Chat** — One-on-one messaging powered by Supabase Realtime.

## Tech Stack
- **Frontend:** Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL, Auth, Realtime, Row Level Security)
- **Deployment:** Vercel