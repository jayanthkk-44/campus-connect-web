-- SQL to be executed in Supabase SQL Editor

-- ==============================================================================
-- PHASE 4 SETUP (Collaborator Finder / Profiles extension)
-- ==============================================================================

-- Add a "skills" array column to the profiles table to support tag filtering.
-- If the column already exists, this statement will safely do nothing or throw a harmless notice.
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS skills TEXT[] DEFAULT '{}'::TEXT[];
