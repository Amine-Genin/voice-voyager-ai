-- ===== MIGRATION: Speech Diagnostics, Exercises, Achievements & Analytics =====

-- ===== NEW ENUMS =====
CREATE TYPE public.speech_issue AS ENUM (
  'rhotacism',          -- /r/ sound issues
  'sigmatism',          -- /s/ sound issues  
  'lambdacism',         -- /l/ sound issues
  'stuttering',         -- Stuttering patterns
  'articulation_weak',  -- General articulation issues
  'speech_rate_fast',   -- Too fast speech
  'speech_rate_slow',   -- Too slow speech
  'clarity_low'         -- Poor clarity overall
);

CREATE TYPE public.exercise_category AS ENUM (
  'pronunciation',
  'breathing',
  'word_repetition',
  'tongue_twister',
  'syllable_isolation',
  'fluency_training'
);

CREATE TYPE public.difficulty_level AS ENUM ('easy', 'medium', 'hard');

CREATE TYPE public.achievement_type AS ENUM (
  'milestone',
  'streak',
  'improvement',
  'completion',
  'special'
);

-- ===== SPEECH DIAGNOSTIC RESULTS TABLE =====
CREATE TABLE public.speech_diagnostics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  diagnostic_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Test sentences data (JSONB for flexibility)
  test_results JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {sentence, spoken_text, similarity, duration, issues}
  
  -- Overall metrics
  average_clarity FLOAT NOT NULL DEFAULT 0,
  average_duration FLOAT NOT NULL DEFAULT 0,
  detected_issues speech_issue[] NOT NULL DEFAULT '{}',
  
  -- Severity scores (0-100)
  rhotacism_score INT DEFAULT 0,
  sigmatism_score INT DEFAULT 0,
  lambdacism_score INT DEFAULT 0,
  stuttering_score INT DEFAULT 0,
  articulation_score INT DEFAULT 0,
  
  overall_speech_quality INT NOT NULL DEFAULT 0, -- 0-100 composite score
  
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_diagnostics_user_date ON public.speech_diagnostics(user_id, diagnostic_date DESC);

-- ===== EXERCISES LIBRARY TABLE =====
CREATE TABLE public.exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category public.exercise_category NOT NULL,
  difficulty public.difficulty_level NOT NULL,
  
  -- Target speech issues this exercise helps with
  target_issues speech_issue[] NOT NULL,
  
  -- Exercise content (JSONB for flexibility)
  content JSONB NOT NULL DEFAULT '{}'::jsonb, -- {sentences: [], instructions: "", tips: ""}
  
  -- Metadata
  duration_seconds INT NOT NULL DEFAULT 60,
  instructions TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_exercises_category ON public.exercises(category);
CREATE INDEX idx_exercises_difficulty ON public.exercises(difficulty);

-- ===== EXERCISE PROGRESS TABLE =====
CREATE TABLE public.exercise_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  
  -- Completion tracking
  attempts INT NOT NULL DEFAULT 0,
  completions INT NOT NULL DEFAULT 0,
  last_attempted TIMESTAMPTZ,
  
  -- Performance metrics
  best_score FLOAT DEFAULT 0,
  average_score FLOAT DEFAULT 0,
  
  -- Mastery level (0-100)
  mastery INT NOT NULL DEFAULT 0,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, exercise_id)
);
CREATE INDEX idx_progress_user ON public.exercise_progress(user_id);
CREATE INDEX idx_progress_mastery ON public.exercise_progress(mastery DESC);

-- ===== SPEECH ANALYSIS METRICS TABLE =====
CREATE TABLE public.speech_analysis_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID REFERENCES public.exercises(id) ON DELETE SET NULL,
  
  -- Raw metrics
  spoken_text TEXT NOT NULL,
  target_text TEXT NOT NULL,
  similarity_score FLOAT NOT NULL, -- 0-1 pronunciation clarity
  speech_duration FLOAT NOT NULL,  -- seconds
  speech_rate FLOAT NOT NULL,      -- words per minute
  
  -- Detected issues in this session
  detected_issues speech_issue[],
  
  -- Quality scoring
  clarity_score INT NOT NULL,      -- 0-100
  fluency_score INT NOT NULL,      -- 0-100
  articulation_score INT NOT NULL, -- 0-100
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_metrics_user_date ON public.speech_analysis_metrics(user_id, created_at DESC);
CREATE INDEX idx_metrics_exercise ON public.speech_analysis_metrics(exercise_id);

-- ===== ACHIEVEMENTS/BADGES TABLE =====
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,      -- e.g., 'first_diagnostic', 'perfect_score'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type public.achievement_type NOT NULL,
  icon TEXT,                       -- emoji or icon name
  
  -- Badge criteria (JSONB for flexibility)
  criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- Reward
  star_reward INT NOT NULL DEFAULT 5,
  
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_achievements_type ON public.achievements(type);

-- ===== USER ACHIEVEMENTS TABLE =====
CREATE TABLE public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);
CREATE INDEX idx_user_achievements_user ON public.user_achievements(user_id);
CREATE INDEX idx_user_achievements_unlocked ON public.user_achievements(unlocked_at DESC);

-- ===== GAMIFICATION STREAKS TABLE =====
CREATE TABLE public.streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  current_streak INT NOT NULL DEFAULT 1,
  longest_streak INT NOT NULL DEFAULT 1,
  
  last_activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);
CREATE INDEX idx_streaks_user ON public.streaks(user_id);

-- ===== DAILY CHALLENGES TABLE =====
CREATE TABLE public.daily_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  target_completions INT NOT NULL DEFAULT 3,
  star_reward INT NOT NULL DEFAULT 10,
  
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(challenge_date, exercise_id)
);
CREATE INDEX idx_challenges_date ON public.daily_challenges(challenge_date);

-- ===== DAILY CHALLENGE PROGRESS TABLE =====
CREATE TABLE public.daily_challenge_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.daily_challenges(id) ON DELETE CASCADE,
  
  completions INT NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, challenge_id)
);
CREATE INDEX idx_challenge_progress_user_date ON public.daily_challenge_progress(user_id, created_at DESC);

-- ===== RECOMMENDED EXERCISES TABLE =====
CREATE TABLE public.recommended_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  
  -- Why it's recommended
  target_issue speech_issue NOT NULL,
  priority INT NOT NULL DEFAULT 0, -- higher = more important
  
  -- Recommendation metadata
  recommended_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, exercise_id)
);
CREATE INDEX idx_recommended_user ON public.recommended_exercises(user_id);
CREATE INDEX idx_recommended_priority ON public.recommended_exercises(priority DESC);

-- ===== PARENT ANALYTICS VIEW =====
CREATE TABLE public.parent_child_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Weekly/monthly stats (updated periodically)
  week_of DATE,
  exercises_completed INT DEFAULT 0,
  total_sessions INT DEFAULT 0,
  average_clarity FLOAT DEFAULT 0,
  speech_quality_trend INT DEFAULT 0, -- -100 to 100, trend direction
  
  -- Problem area focus
  primary_issue speech_issue,
  improvement_areas speech_issue[] DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_analytics_parent_child ON public.parent_child_analytics(parent_id, child_id);
CREATE INDEX idx_analytics_week ON public.parent_child_analytics(week_of);

-- ===== TRIGGERS =====
CREATE TRIGGER update_diagnostics_timestamp BEFORE UPDATE ON public.speech_diagnostics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_exercises_timestamp BEFORE UPDATE ON public.exercises
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_progress_timestamp BEFORE UPDATE ON public.exercise_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_streaks_timestamp BEFORE UPDATE ON public.streaks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_analytics_timestamp BEFORE UPDATE ON public.parent_child_analytics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===== INITIAL SEED DATA: Achievements =====
INSERT INTO public.achievements (code, title, description, type, icon, star_reward) VALUES
  ('first_diagnostic', 'Premier diagnostic', 'Complétez votre premier diagnostic vocal', 'milestone', '🎤', 10),
  ('first_exercise', 'Premier exercice', 'Complétez votre premier exercice', 'completion', '✨', 5),
  ('level_1', 'Niveau 1', 'Atteindre le niveau 1 (10 étoiles)', 'milestone', '⭐', 0),
  ('level_5', 'Niveau 5', 'Atteindre le niveau 5 (50 étoiles)', 'milestone', '⭐⭐', 0),
  ('level_10', 'Niveau 10', 'Atteindre le niveau 10 (100 étoiles)', 'milestone', '⭐⭐⭐', 0),
  ('streak_7', 'Semaine d''entraînement', 'Maintenir une séquence de 7 jours', 'streak', '🔥', 15),
  ('streak_30', 'Athlète du mois', 'Maintenir une séquence de 30 jours', 'streak', '🏆', 50),
  ('perfect_score', 'Score parfait', 'Obtenir un score de 100% sur un exercice', 'improvement', '💯', 20),
  ('rapid_improvement', 'Amélioration rapide', 'Améliorer votre score de 20% en une semaine', 'improvement', '📈', 15),
  ('speech_master', 'Maître de la parole', 'Maîtriser 5 exercices différents', 'completion', '🎯', 25);

-- ===== INITIAL SEED DATA: Exercises =====
INSERT INTO public.exercises (title, description, category, difficulty, target_issues, instructions, content, duration_seconds) VALUES
  (
    'Répétition des sons R',
    'Exercice ciblé pour améliorer la prononciation du son /r/',
    'pronunciation',
    'easy',
    ARRAY['rhotacism']::speech_issue[],
    'Écoutez le son R et répétez-le. Commencez lentement, puis accélérez progressivement.',
    '{"sentences": ["ra", "re", "ri", "ro", "ru", "rat", "riche", "rose", "ruche"], "tips": "Gardez votre langue légèrement en arrière du palais"}'::jsonb,
    120
  ),
  (
    'Sons S et Z',
    'Exercice pour les sons sibilants /s/ et /z/',
    'pronunciation',
    'easy',
    ARRAY['sigmatism']::speech_issue[],
    'Répétez les mots contenant les sons S et Z. Écoutez bien la différence.',
    '{"sentences": ["sac", "sou", "zèbre", "zoo", "soleil", "sa", "si", "su"], "tips": "Positionnez votre langue entre vos dents"}'::jsonb,
    120
  ),
  (
    'Isolation des syllabes',
    'Exercice de prononciation syllabe par syllabe',
    'syllable_isolation',
    'easy',
    ARRAY['articulation_weak']::speech_issue[],
    'Écoutez chaque syllabe et répétez-la isolément, puis avec d''autres.',
    '{"sentences": ["ma-ma", "pa-pa", "ta-ta", "ba-ba", "da-da", "ca-ca"], "tips": "Articulez clairement chaque syllabe"}'::jsonb,
    90
  ),
  (
    'Respiration diaphragmatique',
    'Technique de respiration pour améliorer la fluidité',
    'breathing',
    'easy',
    ARRAY['stuttering', 'speech_rate_fast']::speech_issue[],
    'Inspirez lentement par le nez, retenez votre souffle 3 secondes, puis expirez lentement par la bouche.',
    '{"instructions": "Répétez 10 fois", "tips": "Concentrez-vous sur le rythme régulier"}'::jsonb,
    180
  ),
  (
    'Virelangues progressifs',
    'Exercice avec des virelangues pour améliorer la fluidité',
    'tongue_twister',
    'medium',
    ARRAY['articulation_weak', 'clarity_low']::speech_issue[],
    'Commencez lentement et accélérez progressivement. Répétez chaque virelangue 5 fois.',
    '{"sentences": ["Un chasseur sachant chasser sans son chien", "Les chaussettes de l''archi-duc", "Trois tortues trotteuses"], "tips": "Ne sacrifiez pas la clarté pour la vitesse"}'::jsonb,
    150
  ),
  (
    'Entraînement de fluidité',
    'Exercice pour améliorer la fluidité générale de la parole',
    'fluency_training',
    'hard',
    ARRAY['stuttering', 'clarity_low']::speech_issue[],
    'Lisez le texte à voix haute en essayant de maintenir un rythme régulier et naturel.',
    '{"sentences": ["Bonjour, comment allez-vous?", "J''aimerais beaucoup vous rencontrer.", "C''est une belle journée aujourd''hui."], "tips": "Gardez un débit constant et naturel"}'::jsonb,
    120
  );

-- ===== RLS POLICIES =====
ALTER TABLE public.speech_diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speech_analysis_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenge_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommended_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_analytics ENABLE ROW LEVEL SECURITY;

-- Diagnostics: Users can view their own and parents can view their child's
CREATE POLICY "Users can view own diagnostics" ON public.speech_diagnostics FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Parents can view child diagnostics" ON public.speech_diagnostics FOR SELECT 
  USING (user_id IN (SELECT id FROM public.profiles WHERE parent_id = auth.uid()));
CREATE POLICY "Users can insert own diagnostics" ON public.speech_diagnostics FOR INSERT 
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own diagnostics" ON public.speech_diagnostics FOR UPDATE 
  USING (auth.uid() = user_id);

-- Exercises: Everyone can read, admins can write (no policy = world readable for now)
CREATE POLICY "Anyone can read exercises" ON public.exercises FOR SELECT USING (TRUE);

-- Exercise Progress: Users can manage their own
CREATE POLICY "Users can view own progress" ON public.exercise_progress FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Parents can view child progress" ON public.exercise_progress FOR SELECT 
  USING (user_id IN (SELECT id FROM public.profiles WHERE parent_id = auth.uid()));
CREATE POLICY "Users can insert own progress" ON public.exercise_progress FOR INSERT 
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON public.exercise_progress FOR UPDATE 
  USING (auth.uid() = user_id);

-- Speech Analysis Metrics
CREATE POLICY "Users can view own metrics" ON public.speech_analysis_metrics FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Parents can view child metrics" ON public.speech_analysis_metrics FOR SELECT 
  USING (user_id IN (SELECT id FROM public.profiles WHERE parent_id = auth.uid()));
CREATE POLICY "Users can insert own metrics" ON public.speech_analysis_metrics FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Achievements: Anyone can read
CREATE POLICY "Anyone can read achievements" ON public.achievements FOR SELECT USING (TRUE);

-- User Achievements
CREATE POLICY "Users can view own achievements" ON public.user_achievements FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Parents can view child achievements" ON public.user_achievements FOR SELECT 
  USING (user_id IN (SELECT id FROM public.profiles WHERE parent_id = auth.uid()));
CREATE POLICY "Service can insert achievements" ON public.user_achievements FOR INSERT 
  WITH CHECK (TRUE); -- Will be controlled via RLS on backend

-- Streaks
CREATE POLICY "Users can view own streak" ON public.streaks FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own streak" ON public.streaks FOR INSERT 
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own streak" ON public.streaks FOR UPDATE 
  USING (auth.uid() = user_id);

-- Daily Challenges
CREATE POLICY "Anyone can read challenges" ON public.daily_challenges FOR SELECT USING (TRUE);

-- Daily Challenge Progress
CREATE POLICY "Users can manage own challenge progress" ON public.daily_challenge_progress FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own challenge progress" ON public.daily_challenge_progress FOR INSERT 
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own challenge progress" ON public.daily_challenge_progress FOR UPDATE 
  USING (auth.uid() = user_id);

-- Recommended Exercises
CREATE POLICY "Users can view own recommendations" ON public.recommended_exercises FOR SELECT 
  USING (auth.uid() = user_id);
CREATE POLICY "Service can manage recommendations" ON public.recommended_exercises FOR INSERT 
  WITH CHECK (TRUE);

-- Parent Analytics
CREATE POLICY "Parents can view their analytics" ON public.parent_child_analytics FOR SELECT 
  USING (auth.uid() = parent_id);
