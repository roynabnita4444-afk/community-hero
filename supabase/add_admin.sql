-- Add is_admin column to profiles table
ALTER TABLE public.profiles ADD COLUMN is_admin boolean default false;

-- Policy to allow administrators to update any issue
CREATE POLICY "issues_admin_update"
  ON public.issues
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()) = true
  )
  WITH CHECK (
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()) = true
  );
