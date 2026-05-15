-- Add doctor role and doctor/patient workflow

ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'doctor';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS doctor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_doctor_id ON public.profiles(doctor_id);

CREATE OR REPLACE FUNCTION public.is_my_patient(_child_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = _child_id AND doctor_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_my_patient(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_patient(uuid) TO authenticated;

CREATE POLICY "view doctor patients" ON public.profiles FOR SELECT USING (doctor_id = auth.uid());

CREATE POLICY "view doctor patient sessions" ON public.sessions FOR SELECT USING (public.is_my_patient(user_id));

CREATE TABLE IF NOT EXISTS public.doctor_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  scheduled_date DATE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT doctor_notifications_kind_check CHECK (kind IN ('stagnation_alert', 'appointment_request')),
  CONSTRAINT doctor_notifications_status_check CHECK (status IN ('open', 'sent', 'resolved'))
);

CREATE INDEX IF NOT EXISTS idx_doctor_notifications_doctor ON public.doctor_notifications(doctor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doctor_notifications_child ON public.doctor_notifications(child_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_doctor_notifications_unique_open
  ON public.doctor_notifications(doctor_id, child_id, kind)
  WHERE status = 'open';

ALTER TABLE public.doctor_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "doctor read own notifications" ON public.doctor_notifications FOR SELECT
  USING (doctor_id = auth.uid());

CREATE POLICY "doctor insert own notifications" ON public.doctor_notifications FOR INSERT
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "doctor update own notifications" ON public.doctor_notifications FOR UPDATE
  USING (doctor_id = auth.uid());

CREATE TRIGGER trg_doctor_notifications_updated BEFORE UPDATE ON public.doctor_notifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Update signup profile creation to support doctor role from auth metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_role public.user_role;
  v_code TEXT;
  v_name TEXT;
BEGIN
  IF NEW.is_anonymous THEN
    v_role := 'child';
    v_name := COALESCE(NEW.raw_user_meta_data->>'display_name', 'Petit aventurier');
    LOOP
      v_code := lpad(floor(random()*1000000)::int::text, 6, '0');
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE child_code = v_code);
    END LOOP;
  ELSE
    IF COALESCE(NEW.raw_user_meta_data->>'role', '') = 'doctor' THEN
      v_role := 'doctor';
    ELSE
      v_role := 'parent';
    END IF;
    v_name := COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
    v_code := NULL;
  END IF;

  INSERT INTO public.profiles (id, role, display_name, child_code)
  VALUES (NEW.id, v_role, v_name, v_code);
  RETURN NEW;
END; $$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
