
-- ===== ENUMS =====
CREATE TYPE public.user_role AS ENUM ('parent', 'child');
CREATE TYPE public.session_type AS ENUM ('prononciation', 'respiration', 'compagnon', 'duel', 'sortilege');
CREATE TYPE public.game_type AS ENUM ('pronunciation', 'spell_duel');
CREATE TYPE public.room_status AS ENUM ('waiting', 'playing', 'finished', 'abandoned');

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ===== TABLES (no policies yet) =====
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'parent',
  display_name TEXT,
  child_code TEXT UNIQUE,
  parent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  stars INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_parent_id ON public.profiles(parent_id);
CREATE INDEX idx_profiles_child_code ON public.profiles(child_code);

CREATE TABLE public.sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type public.session_type NOT NULL,
  score INT NOT NULL DEFAULT 0,
  duration_sec INT NOT NULL DEFAULT 0,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user_created ON public.sessions(user_id, created_at DESC);

CREATE TABLE public.match_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_type public.game_type NOT NULL,
  host_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status public.room_status NOT NULL DEFAULT 'waiting',
  invite_code TEXT UNIQUE,
  current_word TEXT,
  round INT NOT NULL DEFAULT 0,
  total_rounds INT NOT NULL DEFAULT 5,
  host_score INT NOT NULL DEFAULT 0,
  guest_score INT NOT NULL DEFAULT 0,
  host_hp INT NOT NULL DEFAULT 100,
  guest_hp INT NOT NULL DEFAULT 100,
  turn_user_id UUID,
  winner_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rooms_status_game ON public.match_rooms(status, game_type, created_at);
CREATE INDEX idx_rooms_invite ON public.match_rooms(invite_code);

CREATE TABLE public.match_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.match_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_events_room ON public.match_events(room_id, created_at);

-- ===== SECURITY DEFINER HELPERS =====
CREATE OR REPLACE FUNCTION public.is_my_child(_child_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = _child_id AND parent_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_room_participant(_room_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.match_rooms WHERE id = _room_id AND (host_id = auth.uid() OR guest_id = auth.uid()));
$$;

CREATE OR REPLACE FUNCTION public.is_opponent(_other UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.match_rooms r
    WHERE (r.host_id = auth.uid() AND r.guest_id = _other)
       OR (r.guest_id = auth.uid() AND r.host_id = _other)
  );
$$;

-- ===== RLS =====
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "view child profile" ON public.profiles FOR SELECT USING (parent_id = auth.uid());
CREATE POLICY "view opponent profile" ON public.profiles FOR SELECT USING (public.is_opponent(id));
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "update child profile" ON public.profiles FOR UPDATE USING (parent_id = auth.uid());
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "view own sessions" ON public.sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "view child sessions" ON public.sessions FOR SELECT USING (public.is_my_child(user_id));
CREATE POLICY "insert own sessions" ON public.sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "view participant or waiting rooms" ON public.match_rooms FOR SELECT USING (
  host_id = auth.uid() OR guest_id = auth.uid() OR status = 'waiting'
);
CREATE POLICY "insert as host" ON public.match_rooms FOR INSERT WITH CHECK (host_id = auth.uid());
CREATE POLICY "update participants or join waiting" ON public.match_rooms FOR UPDATE USING (
  host_id = auth.uid() OR guest_id = auth.uid() OR (status = 'waiting' AND auth.uid() IS NOT NULL)
);

CREATE POLICY "view room events" ON public.match_events FOR SELECT USING (public.is_room_participant(room_id));
CREATE POLICY "insert room events" ON public.match_events FOR INSERT WITH CHECK (
  user_id = auth.uid() AND public.is_room_participant(room_id)
);

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_rooms_updated BEFORE UPDATE ON public.match_rooms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===== AUTO-CREATE PROFILE ON SIGNUP =====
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
    v_role := 'parent';
    v_name := COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));
    v_code := NULL;
  END IF;

  INSERT INTO public.profiles (id, role, display_name, child_code)
  VALUES (NEW.id, v_role, v_name, v_code);
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== REALTIME =====
ALTER TABLE public.match_rooms REPLICA IDENTITY FULL;
ALTER TABLE public.match_events REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.match_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.match_events;
