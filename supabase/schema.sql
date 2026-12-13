-- TFIBANISA.in - TFI BANISALA ADDA
-- Supabase Postgres Schema, Indexes, Triggers, RLS Policies, Views & RPC

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  total_points integer NOT NULL DEFAULT 0 CHECK (total_points >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  role text NOT NULL CHECK (role IN ('hero', 'heroine', 'director'))
);

CREATE TABLE IF NOT EXISTS public.movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}',
  year smallint,
  hero_ids uuid[] NOT NULL DEFAULT '{}',
  heroine_ids uuid[] NOT NULL DEFAULT '{}',
  genre text,
  is_devotional boolean NOT NULL DEFAULT false,
  difficulty smallint NOT NULL DEFAULT 2 CHECK (difficulty BETWEEN 1 AND 3),
  hint1 text,
  hint2 text,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  title text NOT NULL,
  aliases text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game_type text NOT NULL CHECK (game_type IN ('blanks', 'letter_rush', 'song_rush')),
  duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  include_devotional boolean NOT NULL DEFAULT false,
  score integer NOT NULL DEFAULT 0 CHECK (score >= 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.session_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL,
  answer_given text,
  is_correct boolean NOT NULL DEFAULT false,
  time_taken_ms integer NOT NULL DEFAULT 0 CHECK (time_taken_ms >= 0),
  points integer NOT NULL DEFAULT 0 CHECK (points >= 0)
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  game_type text NOT NULL CHECK (game_type IN ('blanks', 'letter_rush', 'song_rush')),
  answer_given text NOT NULL,
  movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_total_points ON public.profiles (total_points DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_movies_active_devotional ON public.movies (active, is_devotional);
CREATE INDEX IF NOT EXISTS idx_songs_movie_id ON public.songs (movie_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_user_ended ON public.game_sessions (user_id, ended_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_sessions_ended_at ON public.game_sessions (ended_at DESC);
CREATE INDEX IF NOT EXISTS idx_session_answers_session_id ON public.session_answers (session_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON public.reports (created_at DESC);

-- ============================================================================
-- 3. AUTH TRIGGER: AUTO-CREATE PROFILE ON NEW USER
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_name text;
  clean_base text;
  candidate_username text;
BEGIN
  raw_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    split_part(COALESCE(NEW.email, 'banisa'), '@', 1),
    'TFI_Fan'
  );

  clean_base := regexp_replace(trim(raw_name), '[^a-zA-Z0-9_ ]', '', 'g');
  clean_base := regexp_replace(clean_base, '\s+', '_', 'g');
  IF length(clean_base) < 3 THEN
    clean_base := 'TFI_Fan';
  END IF;
  clean_base := left(clean_base, 18);

  candidate_username := clean_base;

  -- Ensure uniqueness if another fan already has that name
  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(candidate_username)) THEN
    candidate_username := clean_base || '_' || substr(replace(NEW.id::text, '-', ''), 1, 4);
  END IF;

  INSERT INTO public.profiles (id, username, total_points)
  VALUES (NEW.id, candidate_username, 0)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Public read for active game catalog
DROP POLICY IF EXISTS "Public can read people" ON public.people;
CREATE POLICY "Public can read people"
  ON public.people FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read active movies" ON public.movies;
CREATE POLICY "Public can read active movies"
  ON public.movies FOR SELECT
  TO anon, authenticated
  USING (active = true);

DROP POLICY IF EXISTS "Public can read songs of active movies" ON public.songs;
CREATE POLICY "Public can read songs of active movies"
  ON public.songs FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.movies m
      WHERE m.id = songs.movie_id AND m.active = true
    )
  );

-- Profiles: users can view and update only their own username (never total_points)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own username" ON public.profiles;
CREATE POLICY "Users can update own username"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (username) ON public.profiles TO authenticated;

-- Game sessions & answers: owner read only; writes happen exclusively via RPC
DROP POLICY IF EXISTS "Users can read own game sessions" ON public.game_sessions;
CREATE POLICY "Users can read own game sessions"
  ON public.game_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can read own session answers" ON public.session_answers;
CREATE POLICY "Users can read own session answers"
  ON public.session_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.game_sessions gs
      WHERE gs.id = session_answers.session_id AND gs.user_id = auth.uid()
    )
  );

-- Reports: anyone can submit a missing-alias report; no public read
DROP POLICY IF EXISTS "Anyone can insert reports" ON public.reports;
CREATE POLICY "Anyone can insert reports"
  ON public.reports FOR INSERT
  TO anon, authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- ============================================================================
-- 5. LEADERBOARD VIEWS (expose only username and points)
-- ============================================================================

CREATE OR REPLACE VIEW public.leaderboard_all_time AS
SELECT
  username,
  total_points AS points
FROM public.profiles
WHERE total_points > 0
ORDER BY total_points DESC, created_at ASC;

CREATE OR REPLACE VIEW public.leaderboard_weekly AS
SELECT
  p.username,
  COALESCE(SUM(gs.score), 0)::integer AS points
FROM public.profiles p
JOIN public.game_sessions gs ON gs.user_id = p.id
WHERE gs.ended_at >= (now() - interval '7 days')
GROUP BY p.id, p.username
HAVING COALESCE(SUM(gs.score), 0) > 0
ORDER BY points DESC, MIN(gs.ended_at) ASC;

GRANT SELECT ON public.leaderboard_all_time TO anon, authenticated;
GRANT SELECT ON public.leaderboard_weekly TO anon, authenticated;

-- ============================================================================
-- 6. SECURE SCORE SUBMISSION RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_game_result(
  game_type text,
  duration_seconds integer,
  include_devotional boolean,
  score integer,
  answers jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_max_score integer;
  v_session_id uuid;
  v_new_total integer;
  v_answer jsonb;
  v_movie_id uuid;
  v_recent_dup uuid;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to save score';
  END IF;

  IF game_type NOT IN ('blanks', 'letter_rush', 'song_rush') THEN
    RAISE EXCEPTION 'Invalid game_type: %', game_type;
  END IF;

  IF duration_seconds < 0 OR duration_seconds > 3600 THEN
    RAISE EXCEPTION 'Invalid duration_seconds';
  END IF;

  v_max_score := CASE game_type
    WHEN 'blanks' THEN 1300
    WHEN 'song_rush' THEN 1360
    WHEN 'letter_rush' THEN 15000
    ELSE 0
  END;

  IF score < 0 OR score > v_max_score THEN
    RAISE EXCEPTION 'Score out of valid range for %', game_type;
  END IF;

  -- Prevent accidental duplicate submissions within 10 seconds
  SELECT gs.id INTO v_recent_dup
  FROM public.game_sessions gs
  WHERE gs.user_id = v_user_id
    AND gs.game_type = submit_game_result.game_type
    AND gs.score = submit_game_result.score
    AND gs.duration_seconds = submit_game_result.duration_seconds
    AND gs.ended_at >= (now() - interval '10 seconds')
  LIMIT 1;

  IF v_recent_dup IS NOT NULL THEN
    SELECT total_points INTO v_new_total FROM public.profiles WHERE id = v_user_id;
    RETURN jsonb_build_object(
      'session_id', v_recent_dup,
      'new_total_points', COALESCE(v_new_total, 0),
      'deduplicated', true
    );
  END IF;

  -- Ensure profile row exists
  INSERT INTO public.profiles (id, username, total_points)
  VALUES (v_user_id, 'TFI_Fan_' || substr(replace(v_user_id::text, '-', ''), 1, 6), 0)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.game_sessions (
    user_id,
    game_type,
    duration_seconds,
    include_devotional,
    score,
    started_at,
    ended_at
  )
  VALUES (
    v_user_id,
    submit_game_result.game_type,
    submit_game_result.duration_seconds,
    submit_game_result.include_devotional,
    submit_game_result.score,
    now() - make_interval(secs => GREATEST(0, submit_game_result.duration_seconds)),
    now()
  )
  RETURNING id INTO v_session_id;

  IF jsonb_typeof(answers) = 'array' THEN
    FOR v_answer IN SELECT * FROM jsonb_array_elements(answers)
    LOOP
      v_movie_id := NULL;
      IF COALESCE(v_answer ->> 'movie_id', '') <> '' THEN
        BEGIN
          v_movie_id := (v_answer ->> 'movie_id')::uuid;
          IF NOT EXISTS (SELECT 1 FROM public.movies m WHERE m.id = v_movie_id) THEN
            v_movie_id := NULL;
          END IF;
        EXCEPTION WHEN invalid_text_representation THEN
          v_movie_id := NULL;
        END;
      END IF;

      INSERT INTO public.session_answers (
        session_id,
        movie_id,
        answer_given,
        is_correct,
        time_taken_ms,
        points
      )
      VALUES (
        v_session_id,
        v_movie_id,
        left(COALESCE(v_answer ->> 'answer_given', ''), 200),
        COALESCE((v_answer ->> 'is_correct')::boolean, false),
        GREATEST(0, COALESCE((v_answer ->> 'time_taken_ms')::integer, 0)),
        GREATEST(0, COALESCE((v_answer ->> 'points')::integer, 0))
      );
    END LOOP;
  END IF;

  UPDATE public.profiles
  SET total_points = total_points + submit_game_result.score
  WHERE id = v_user_id
  RETURNING total_points INTO v_new_total;

  RETURN jsonb_build_object(
    'session_id', v_session_id,
    'new_total_points', v_new_total,
    'deduplicated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_game_result(text, integer, boolean, integer, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_game_result(text, integer, boolean, integer, jsonb) TO authenticated;
