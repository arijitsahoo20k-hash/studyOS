import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing Supabase environment variables. Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce'
  },
  realtime: {
    params: { eventsPerSecond: 10 }
  },
  db: { schema: 'public' }
});

// Typed helpers
export const db = {
  profiles: () => supabase.from('profiles'),
  exams: () => supabase.from('exams'),
  tasks: () => supabase.from('tasks'),
  mistakes: () => supabase.from('mistakes'),
  notes: () => supabase.from('notes'),
  noteFolders: () => supabase.from('notebook_folders'),
  noteVersions: () => supabase.from('note_versions'),
  studyLogs: () => supabase.from('study_logs'),
  revisions: () => supabase.from('revisions'),
  syllabus: () => supabase.from('syllabus_chapters'),
  mockTests: () => supabase.from('mock_tests'),
  formulas: () => supabase.from('formulas'),
  dpps: () => supabase.from('dpps'),
  widgetLayouts: () => supabase.from('widget_layouts'),
  userSettings: () => supabase.from('user_settings'),
};

export const storage = {
  mistakes: () => supabase.storage.from('mistake-attachments'),
  notes: () => supabase.storage.from('note-images'),
  avatars: () => supabase.storage.from('avatars'),
};

export default supabase;
