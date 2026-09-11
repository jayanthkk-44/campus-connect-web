-- SQL to be executed in Supabase SQL Editor

-- ==============================================================================
-- PHASE 5 SETUP (Academic Notes & Resources)
-- ==============================================================================

-- 1. ACADEMIC_NOTES TABLE
CREATE TABLE IF NOT EXISTS public.academic_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  course TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_size_bytes BIGINT,
  download_count INT DEFAULT 0 NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Foreign key relationship to profiles for joins
ALTER TABLE public.academic_notes 
  DROP CONSTRAINT IF EXISTS fk_notes_profiles,
  ADD CONSTRAINT fk_notes_profiles 
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE public.academic_notes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Notes are viewable by authenticated users" ON public.academic_notes;
CREATE POLICY "Notes are viewable by authenticated users" 
  ON public.academic_notes FOR SELECT 
  TO authenticated 
  USING (true);

DROP POLICY IF EXISTS "Users can insert their own notes" ON public.academic_notes;
CREATE POLICY "Users can insert their own notes" 
  ON public.academic_notes FOR INSERT 
  TO authenticated 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notes" ON public.academic_notes;
CREATE POLICY "Users can update their own notes" 
  ON public.academic_notes FOR UPDATE 
  TO authenticated 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own notes" ON public.academic_notes;
CREATE POLICY "Users can delete their own notes" 
  ON public.academic_notes FOR DELETE 
  TO authenticated 
  USING (auth.uid() = user_id);

-- RPC Function to safely increment download count
CREATE OR REPLACE FUNCTION increment_note_download(note_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.academic_notes
  SET download_count = download_count + 1
  WHERE id = note_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 2. STORAGE BUCKET: notes-files (PRIVATE)
INSERT INTO storage.buckets (id, name, public)
VALUES ('notes-files', 'notes-files', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Storage RLS Policies
DROP POLICY IF EXISTS "Authenticated users can view note files" ON storage.objects;
CREATE POLICY "Authenticated users can view note files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'notes-files');

DROP POLICY IF EXISTS "Authenticated users can upload note files" ON storage.objects;
CREATE POLICY "Authenticated users can upload note files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'notes-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete their own note files" ON storage.objects;
CREATE POLICY "Users can delete their own note files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'notes-files' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
