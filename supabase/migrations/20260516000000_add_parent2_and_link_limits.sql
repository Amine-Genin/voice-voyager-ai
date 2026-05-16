-- Add second parent support
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS parent2_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_parent2_id ON public.profiles(parent2_id);

-- Allow parent2 to view child profile
CREATE POLICY "view child profile 2" ON public.profiles FOR SELECT USING (parent2_id = auth.uid());
CREATE POLICY "update child profile 2" ON public.profiles FOR UPDATE USING (parent2_id = auth.uid());

-- Allow parent2 to view child sessions
CREATE POLICY "view child sessions 2" ON public.sessions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = user_id AND parent2_id = auth.uid())
);
