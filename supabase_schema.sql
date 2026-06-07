-- ============================================================
-- StudyOS — Complete PostgreSQL Schema
-- Run this in Supabase SQL Editor (in order)
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  target_exam TEXT DEFAULT 'JEE Advanced',
  target_rank INTEGER,
  target_percentile NUMERIC(5,2),
  exam_date DATE,
  preparation_start DATE DEFAULT CURRENT_DATE,
  daily_goal_hours NUMERIC(4,2) DEFAULT 8,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_study_date DATE,
  timezone TEXT DEFAULT 'Asia/Kolkata',
  theme TEXT DEFAULT 'dark',
  onboarded BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- EXAMS
-- ============================================================
CREATE TABLE exams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  full_name TEXT,
  exam_date DATE NOT NULL,
  registration_deadline DATE,
  target_rank INTEGER,
  target_percentile NUMERIC(5,2),
  target_score INTEGER,
  max_score INTEGER DEFAULT 300,
  importance TEXT DEFAULT 'high' CHECK (importance IN ('critical','high','medium','low')),
  status TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming','appeared','cleared','missed')),
  notes TEXT,
  website_url TEXT,
  color TEXT DEFAULT '#6C63FF',
  subjects JSONB DEFAULT '["Physics","Chemistry","Mathematics"]',
  syllabus_completion NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exam_select" ON exams FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "exam_insert" ON exams FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "exam_update" ON exams FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "exam_delete" ON exams FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_exams_user_date ON exams(user_id, exam_date);

-- ============================================================
-- TASKS
-- ============================================================
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT,
  chapter TEXT,
  topic TEXT,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('urgent','high','medium','low')),
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done','archived')),
  due_date TIMESTAMPTZ,
  reminder_at TIMESTAMPTZ,
  repeat_rule TEXT,
  estimated_minutes INTEGER,
  actual_minutes INTEGER,
  tags TEXT[] DEFAULT '{}',
  labels TEXT[] DEFAULT '{}',
  order_index INTEGER DEFAULT 0,
  is_pinned BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "task_select" ON tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "task_insert" ON tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "task_update" ON tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "task_delete" ON tasks FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX idx_tasks_due_date ON tasks(user_id, due_date);
CREATE INDEX idx_tasks_parent ON tasks(parent_id);

-- ============================================================
-- MISTAKES
-- ============================================================
CREATE TABLE mistakes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  chapter TEXT NOT NULL,
  topic TEXT,
  source TEXT,
  question_text TEXT,
  question_image_url TEXT,
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard','very_hard')),
  mistake_type TEXT NOT NULL CHECK (mistake_type IN ('conceptual','calculation','silly','formula','time_management','guessing','reading','other')),
  correct_approach TEXT,
  wrong_approach TEXT,
  learning_notes TEXT,
  revision_status TEXT DEFAULT 'pending' CHECK (revision_status IN ('pending','revised_once','revised_twice','mastered')),
  revision_count INTEGER DEFAULT 0,
  confidence_level INTEGER DEFAULT 1 CHECK (confidence_level BETWEEN 1 AND 5),
  last_revised_at TIMESTAMPTZ,
  attachments TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE mistakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mistake_select" ON mistakes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "mistake_insert" ON mistakes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "mistake_update" ON mistakes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "mistake_delete" ON mistakes FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_mistakes_subject ON mistakes(user_id, subject);
CREATE INDEX idx_mistakes_type ON mistakes(user_id, mistake_type);
CREATE INDEX idx_mistakes_revision ON mistakes(user_id, revision_status);
CREATE INDEX idx_mistakes_fts ON mistakes USING GIN(to_tsvector('english', coalesce(question_text,'') || ' ' || coalesce(chapter,'') || ' ' || coalesce(topic,'')));

-- ============================================================
-- NOTEBOOK FOLDERS
-- ============================================================
CREATE TABLE notebook_folders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES notebook_folders(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6C63FF',
  icon TEXT DEFAULT 'folder',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notebook_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "folder_select" ON notebook_folders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "folder_insert" ON notebook_folders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "folder_update" ON notebook_folders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "folder_delete" ON notebook_folders FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- NOTES
-- ============================================================
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  folder_id UUID REFERENCES notebook_folders(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT 'Untitled',
  content JSONB DEFAULT '{}',
  content_text TEXT DEFAULT '',
  subject TEXT,
  chapter TEXT,
  tags TEXT[] DEFAULT '{}',
  color TEXT DEFAULT 'default',
  cover_image TEXT,
  is_pinned BOOLEAN DEFAULT FALSE,
  is_favorite BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  template TEXT,
  version INTEGER DEFAULT 1,
  word_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "note_select" ON notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "note_insert" ON notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "note_update" ON notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "note_delete" ON notes FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_notes_folder ON notes(user_id, folder_id);
CREATE INDEX idx_notes_pinned ON notes(user_id, is_pinned);
CREATE INDEX idx_notes_fts ON notes USING GIN(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(content_text,'')));

-- Note versions for history
CREATE TABLE note_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  note_id UUID NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content JSONB,
  version INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE note_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "nv_select" ON note_versions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "nv_insert" ON note_versions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- STUDY LOGS
-- ============================================================
CREATE TABLE study_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  chapter TEXT,
  topic TEXT,
  study_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER GENERATED ALWAYS AS (
    EXTRACT(EPOCH FROM (end_time - start_time)) / 60
  ) STORED,
  mood TEXT DEFAULT 'neutral' CHECK (mood IN ('great','good','neutral','tired','bad')),
  productivity_score INTEGER DEFAULT 3 CHECK (productivity_score BETWEEN 1 AND 5),
  remarks TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE study_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sl_select" ON study_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "sl_insert" ON study_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "sl_update" ON study_logs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "sl_delete" ON study_logs FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_study_logs_date ON study_logs(user_id, study_date DESC);
CREATE INDEX idx_study_logs_subject ON study_logs(user_id, subject);

-- ============================================================
-- REVISIONS
-- ============================================================
CREATE TABLE revisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  chapter TEXT NOT NULL,
  topic TEXT,
  revision_number INTEGER DEFAULT 1,
  scheduled_date DATE,
  completed_date DATE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','done','skipped','overdue')),
  confidence_before INTEGER CHECK (confidence_before BETWEEN 1 AND 5),
  confidence_after INTEGER CHECK (confidence_after BETWEEN 1 AND 5),
  notes TEXT,
  duration_minutes INTEGER,
  next_revision_date DATE,
  interval_days INTEGER DEFAULT 1,
  ease_factor NUMERIC(4,2) DEFAULT 2.5,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE revisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rev_select" ON revisions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "rev_insert" ON revisions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "rev_update" ON revisions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "rev_delete" ON revisions FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_revisions_date ON revisions(user_id, scheduled_date);
CREATE INDEX idx_revisions_status ON revisions(user_id, status);

-- ============================================================
-- SYLLABUS
-- ============================================================
CREATE TABLE syllabus_chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL CHECK (subject IN ('Physics','Chemistry','Mathematics')),
  chapter_name TEXT NOT NULL,
  chapter_number INTEGER,
  theory_status TEXT DEFAULT 'not_started' CHECK (theory_status IN ('not_started','in_progress','done')),
  theory_completion INTEGER DEFAULT 0 CHECK (theory_completion BETWEEN 0 AND 100),
  questions_status TEXT DEFAULT 'not_started' CHECK (questions_status IN ('not_started','in_progress','done')),
  questions_completion INTEGER DEFAULT 0 CHECK (questions_completion BETWEEN 0 AND 100),
  mock_readiness INTEGER DEFAULT 0 CHECK (mock_readiness BETWEEN 0 AND 100),
  confidence_level INTEGER DEFAULT 1 CHECK (confidence_level BETWEEN 1 AND 5),
  is_important BOOLEAN DEFAULT TRUE,
  weightage INTEGER DEFAULT 5,
  notes TEXT,
  last_studied_at DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE syllabus_chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "syl_select" ON syllabus_chapters FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "syl_insert" ON syllabus_chapters FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "syl_update" ON syllabus_chapters FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "syl_delete" ON syllabus_chapters FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_syllabus_subject ON syllabus_chapters(user_id, subject);
CREATE UNIQUE INDEX idx_syllabus_unique ON syllabus_chapters(user_id, subject, chapter_name);

-- ============================================================
-- MOCK TESTS
-- ============================================================
CREATE TABLE mock_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  test_type TEXT DEFAULT 'full' CHECK (test_type IN ('full','part','mini','chapter','subject')),
  exam_type TEXT DEFAULT 'JEE Main',
  test_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_marks INTEGER DEFAULT 300,
  scored_marks NUMERIC(6,2),
  percentile NUMERIC(5,2),
  rank INTEGER,
  total_questions INTEGER DEFAULT 90,
  attempted INTEGER DEFAULT 0,
  correct INTEGER DEFAULT 0,
  wrong INTEGER DEFAULT 0,
  unattempted INTEGER DEFAULT 0,
  time_taken_minutes INTEGER,
  subject_breakdown JSONB DEFAULT '{}',
  topic_breakdown JSONB DEFAULT '{}',
  analysis_notes TEXT,
  areas_of_improvement TEXT,
  strengths TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE mock_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mt_select" ON mock_tests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "mt_insert" ON mock_tests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "mt_update" ON mock_tests FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "mt_delete" ON mock_tests FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_mock_tests_date ON mock_tests(user_id, test_date DESC);

-- ============================================================
-- FORMULA VAULT
-- ============================================================
CREATE TABLE formulas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  chapter TEXT NOT NULL,
  topic TEXT,
  title TEXT NOT NULL,
  formula_latex TEXT NOT NULL,
  formula_description TEXT,
  derivation TEXT,
  conditions TEXT,
  units TEXT,
  example TEXT,
  is_favorite BOOLEAN DEFAULT FALSE,
  revision_status TEXT DEFAULT 'not_revised' CHECK (revision_status IN ('not_revised','revising','memorized')),
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE formulas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "formula_select" ON formulas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "formula_insert" ON formulas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "formula_update" ON formulas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "formula_delete" ON formulas FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_formulas_subject ON formulas(user_id, subject);
CREATE INDEX idx_formulas_favorite ON formulas(user_id, is_favorite);
CREATE INDEX idx_formulas_fts ON formulas USING GIN(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(formula_description,'')));

-- ============================================================
-- DPP / MODULE TRACKER
-- ============================================================
CREATE TABLE dpps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT DEFAULT 'dpp' CHECK (type IN ('dpp','module','assignment','practice_sheet','test_paper')),
  subject TEXT NOT NULL,
  chapter TEXT,
  topic TEXT,
  source TEXT,
  total_questions INTEGER,
  attempted INTEGER DEFAULT 0,
  correct INTEGER DEFAULT 0,
  wrong INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','in_progress','done','skipped')),
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  due_date DATE,
  completed_date DATE,
  score_percentage NUMERIC(5,2),
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE dpps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dpp_select" ON dpps FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "dpp_insert" ON dpps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "dpp_update" ON dpps FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "dpp_delete" ON dpps FOR DELETE USING (auth.uid() = user_id);
CREATE INDEX idx_dpps_status ON dpps(user_id, status);
CREATE INDEX idx_dpps_subject ON dpps(user_id, subject);

-- ============================================================
-- DASHBOARD WIDGET LAYOUTS
-- ============================================================
CREATE TABLE widget_layouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  layout JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE widget_layouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wl_select" ON widget_layouts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "wl_insert" ON widget_layouts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "wl_update" ON widget_layouts FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- USER SETTINGS
-- ============================================================
CREATE TABLE user_settings (
  id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  notifications_enabled BOOLEAN DEFAULT TRUE,
  reminder_time TIME DEFAULT '08:00:00',
  daily_goal_minutes INTEGER DEFAULT 480,
  subjects_order TEXT[] DEFAULT ARRAY['Physics','Chemistry','Mathematics'],
  accent_color TEXT DEFAULT '#6C63FF',
  font_size TEXT DEFAULT 'medium',
  compact_mode BOOLEAN DEFAULT FALSE,
  show_motivational_quotes BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "us_select" ON user_settings FOR SELECT USING (auth.uid() = id);
CREATE POLICY "us_insert" ON user_settings FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "us_update" ON user_settings FOR UPDATE USING (auth.uid() = id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','exams','tasks','mistakes','notebook_folders','notes','study_logs','revisions','syllabus_chapters','mock_tests','formulas','dpps','widget_layouts','user_settings'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t, t);
  END LOOP;
END;
$$;

-- ============================================================
-- REALTIME SUBSCRIPTIONS (enable for key tables)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE study_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE revisions;
ALTER PUBLICATION supabase_realtime ADD TABLE mistakes;

-- ============================================================
-- USEFUL VIEWS
-- ============================================================
CREATE VIEW study_stats AS
SELECT
  user_id,
  study_date,
  SUM(duration_minutes) AS total_minutes,
  COUNT(*) AS session_count,
  AVG(productivity_score) AS avg_productivity
FROM study_logs
GROUP BY user_id, study_date;

CREATE VIEW subject_progress AS
SELECT
  user_id,
  subject,
  COUNT(*) AS total_chapters,
  AVG(theory_completion) AS avg_theory,
  AVG(questions_completion) AS avg_questions,
  AVG(mock_readiness) AS avg_readiness,
  AVG(confidence_level) AS avg_confidence
FROM syllabus_chapters
GROUP BY user_id, subject;
