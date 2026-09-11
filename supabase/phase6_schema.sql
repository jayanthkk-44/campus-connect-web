-- SQL to be executed in Supabase SQL Editor

-- ==============================================================================
-- PHASE 6 SETUP (Campus Events & RSVPs)
-- ==============================================================================

-- 1. EVENTS TABLE
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  max_attendees INT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Safely add columns in case the table was previously created but is missing them
DO $$
BEGIN
  BEGIN
    ALTER TABLE public.events ADD COLUMN title TEXT;
  EXCEPTION WHEN duplicate_column THEN END;
  
  BEGIN
    ALTER TABLE public.events ADD COLUMN description TEXT;
  EXCEPTION WHEN duplicate_column THEN END;
  
  BEGIN
    ALTER TABLE public.events ADD COLUMN location TEXT;
  EXCEPTION WHEN duplicate_column THEN END;
  
  BEGIN
    ALTER TABLE public.events ADD COLUMN start_time TIMESTAMPTZ;
  EXCEPTION WHEN duplicate_column THEN END;
  
  BEGIN
    ALTER TABLE public.events ADD COLUMN end_time TIMESTAMPTZ;
  EXCEPTION WHEN duplicate_column THEN END;
  
  BEGIN
    ALTER TABLE public.events ADD COLUMN max_attendees INT;
  EXCEPTION WHEN duplicate_column THEN END;
END $$;

-- Ensure foreign key relationship to profiles for joins
ALTER TABLE public.events 
  DROP CONSTRAINT IF EXISTS fk_events_profiles,
  ADD CONSTRAINT fk_events_profiles 
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for events
DROP POLICY IF EXISTS "Events are viewable by authenticated users" ON public.events;
CREATE POLICY "Events are viewable by authenticated users" 
  ON public.events FOR SELECT 
  TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Users can insert their own events" ON public.events;
CREATE POLICY "Users can insert their own events" 
  ON public.events FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own events" ON public.events;
CREATE POLICY "Users can update their own events" 
  ON public.events FOR UPDATE 
  TO authenticated 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own events" ON public.events;
CREATE POLICY "Users can delete their own events" 
  ON public.events FOR DELETE 
  TO authenticated 
  USING (auth.uid() = user_id);


-- 2. EVENT RSVPS TABLE
CREATE TABLE IF NOT EXISTS public.event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT unique_event_user_rsvp UNIQUE (event_id, user_id)
);

-- Enable RLS
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;

-- RLS Policies for event_rsvps
DROP POLICY IF EXISTS "RSVPs are viewable by authenticated users" ON public.event_rsvps;
CREATE POLICY "RSVPs are viewable by authenticated users" 
  ON public.event_rsvps FOR SELECT 
  TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Users can RSVP to events" ON public.event_rsvps;
CREATE POLICY "Users can RSVP to events" 
  ON public.event_rsvps FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can cancel their own RSVP" ON public.event_rsvps;
CREATE POLICY "Users can cancel their own RSVP" 
  ON public.event_rsvps FOR DELETE 
  TO authenticated 
  USING (auth.uid() = user_id);
