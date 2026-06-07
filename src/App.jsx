import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import AppShell from '@/components/common/AppShell';
import LoadingPage from '@/components/common/LoadingPage';
import '@/styles/globals.css';

// Lazy-loaded pages
const AuthPage      = lazy(() => import('@/pages/AuthPage'));
const Dashboard     = lazy(() => import('@/pages/Dashboard'));
const TasksPage     = lazy(() => import('@/pages/TasksPage'));
const MistakesPage  = lazy(() => import('@/pages/MistakesPage'));
const NotesPage     = lazy(() => import('@/pages/NotesPage'));
const NoteEditor    = lazy(() => import('@/pages/NoteEditor'));
const StudyLogPage  = lazy(() => import('@/pages/StudyLogPage'));
const RevisionPage  = lazy(() => import('@/pages/RevisionPage'));
const SyllabusPage  = lazy(() => import('@/pages/SyllabusPage'));
const MockTestPage  = lazy(() => import('@/pages/MockTestPage'));
const FormulaPage   = lazy(() => import('@/pages/FormulaPage'));
const DPPPage       = lazy(() => import('@/pages/DPPPage'));
const InsightsPage  = lazy(() => import('@/pages/InsightsPage'));
const ExamsPage     = lazy(() => import('@/pages/ExamsPage'));
const SettingsPage  = lazy(() => import('@/pages/SettingsPage'));
const OnboardPage   = lazy(() => import('@/pages/OnboardPage'));

function ProtectedRoute({ children }) {
  const { user, loading, profile } = useAuth();
  if (loading) return <LoadingPage />;
  if (!user) return <Navigate to="/auth" replace />;
  // Only redirect to onboard once profile has loaded and is confirmed un-onboarded
  if (profile !== null && !profile.onboarded) return <Navigate to="/onboard" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingPage />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

// Onboard route: must be authenticated but NOT yet onboarded
function OnboardRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingPage />;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
        <Route path="/auth"    element={<PublicRoute><AuthPage /></PublicRoute>} />
        <Route path="/onboard" element={<OnboardRoute><OnboardPage /></OnboardRoute>} />
        <Route path="/" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"  element={<Dashboard />} />
          <Route path="tasks"      element={<TasksPage />} />
          <Route path="mistakes"   element={<MistakesPage />} />
          <Route path="notes"      element={<NotesPage />} />
          <Route path="notes/:id"  element={<NoteEditor />} />
          <Route path="study-log"  element={<StudyLogPage />} />
          <Route path="revision"   element={<RevisionPage />} />
          <Route path="syllabus"   element={<SyllabusPage />} />
          <Route path="mock-tests" element={<MockTestPage />} />
          <Route path="formulas"   element={<FormulaPage />} />
          <Route path="dpp"        element={<DPPPage />} />
          <Route path="insights"   element={<InsightsPage />} />
          <Route path="exams"      element={<ExamsPage />} />
          <Route path="settings"   element={<SettingsPage />} />
        </Route>
        {/* Catch-all: unauthenticated → /auth; authenticated → /dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--color-surface-2)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontFamily: 'var(--font-primary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              boxShadow: 'var(--shadow-medium)',
            },
            success: { iconTheme: { primary: 'var(--color-success)', secondary: 'var(--color-surface)' } },
            error:   { iconTheme: { primary: 'var(--color-danger)',  secondary: 'var(--color-surface)' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}
