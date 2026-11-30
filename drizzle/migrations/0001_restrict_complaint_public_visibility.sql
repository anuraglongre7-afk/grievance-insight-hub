-- Make the public read rule depend on a real column instead of letting every row through.
ALTER TABLE public.complaints
  ADD COLUMN visibility text NOT NULL DEFAULT 'public'
  CHECK (visibility IN ('public','internal'));

COMMENT ON COLUMN public.complaints.visibility IS 'public = visible to visitors through the Data API; internal = hidden from public views, app-privileged only';

DROP POLICY "Anyone can read complaints" ON public.complaints;

CREATE POLICY "Public complaints are readable by anyone"
ON public.complaints
FOR SELECT
TO anon, authenticated
USING (visibility = 'public');

DROP POLICY "Anyone can submit complaints" ON public.complaints;

CREATE POLICY "Anyone can submit public complaints"
ON public.complaints
FOR INSERT
TO anon, authenticated
WITH CHECK (
  visibility = 'public'
  AND status = 'Pending'::text
  AND length(title) >= 3
  AND length(title) <= 200
  AND length(description) >= 10
  AND length(description) <= 2000
);