-- Add photo columns to activities table
ALTER TABLE public.activities 
ADD COLUMN photo_url_1 TEXT,
ADD COLUMN photo_url_2 TEXT;

-- Note: Using existing 'photos' bucket from main migration for consistency
-- The 'photos' bucket is already created in the main migration with proper policies