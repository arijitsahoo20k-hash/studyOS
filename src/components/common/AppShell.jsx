import { useState, useEffect, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CheckSquare, AlertCircle, BookOpen,
  Clock, RefreshCw, BookMarked, BarChart3, TestTube,
  Sigma, Layers, Calendar, Settings, LogOut,
  ChevronLeft, ChevronRight, Moon, Sun, Menu, X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard',    group: 'main'     },
  { to: '/tasks',      icon: CheckSquare,     label: 'Tasks',         group: 'main'     },
  { to: '/study-log',  icon: Clock,           label: 'Study Log',     group: 'study'    },
  { to: '/revision',   icon: RefreshCw,       label: 'Revision OS',   group: 'study'    },
  { to: '/syllabus',   icon: BookMarked,      label: 'Syllabus',      group: 'study'    },
  { to: '/mistakes',   icon: AlertCircle,     label: 'Mistakes',      group: 'study'    },
  { to: '/notes',      icon: BookOpen,        label: 'Notebook',      group: 'content'  },
  { to: '/formulas',   icon: Sigma,           label: 'Formula Vault', group: 'content'  },
  { to: '/dpp',        icon: Layers,          label: 'DPP Tracker',   group: 'content'  },
  { to: '/mock-tests', icon: TestTube,        label: 'Mock Tests',    group: 'analysis' },
  { to: '/insights',   icon: BarChart3,       label: 'Insights',      group: 'analysis' },
  { to: '/exams',      icon: Calendar,        label: 'Exams',         group: 'analysis' },
];

const GROUPS = { main: 'Core', study: 'Study', content: 'Content', analysis: 'Analytics' };

const BOTTOM_NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home'    },
  { to: '/tasks',     icon: CheckSquare,     label: 'Tasks'   },
  { to: '/study-log', icon: Clock,           label: 'Log'     },
  { to: '/notes',     icon: BookOpen,        label: 'Notes'   },
  { to: '/insights',  icon: BarChart3,       label: 'Insights'},
];

// Extracted as a proper named component (not nested) to avoid remount on every render
function SidebarInner({ collapsed, profile, user, onSignOut }) {
  const grouped = Object.entries(GROUPS).map(([key, label]) => ({
    label,
    items: NAV.filter(n => n.group === key),
  }));

  return (
    <>
      {/* Logo */}
      <div style={{ padding: 'var(--spacing-sm) var(--spacing-md)', marginBottom: 'var(--spacing-md)', display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
        <div style={{
          width: 34, height: 34, borderRadius: 'var(--radius-sm)',
          background: 'linear-gradient(135deg, #6C63FF, #A78BFA)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, fontWeight: 900, color: 'white', flexShrink: 0,
          boxShadow: '0 4px 12px rgba(108,99,255,0.4)',
        }}>S</div>
        {!collapsed && (
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontWeight: 900, fontSize: 'var(--font-size-md)', letterSpacing: '-0.02em', lineHeight: 1 }}>StudyOS</div>
            <div style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>JEE Aspirant</div>
          </div>
        )}
      </div>

      {/* Nav groups */}
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)', overflowY: 'auto' }}>
        {grouped.map(({ label, items }) => (
          <div key={label}>
            {!collapsed && (
              <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '4px var(--spacing-sm)', marginBottom: '2px' }}>
                {label}
              </div>
            )}
            {items.map(({ to, icon: Icon, label: lbl }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                title={collapsed ? lbl : undefined}
                style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
              >
                <span className="nav-icon"><Icon size={18} /></span>
                {!collapsed && <span className="nav-label">{lbl}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Profile + Sign out */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)', borderTop: '1px solid var(--color-border)', paddingTop: 'var(--spacing-sm)', marginTop: 'var(--spacing-sm)' }}>
        <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}>
          <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg, #6C63FF, #A78BFA)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: 'white', flexShrink: 0 }}>
            {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          {!collapsed && <span className="nav-label truncate" style={{ fontSize: 'var(--font-size-xs)' }}>{profile?.full_name || user?.email}</span>}
        </NavLink>

        <button
          onClick={onSignOut}
          className="nav-item"
          style={{ justifyContent: collapsed ? 'center' : 'flex-start', color: 'var(--color-danger)', border: 'none', background: 'none', width: '100%', cursor: 'pointer' }}
        >
          <span className="nav-icon"><LogOut size={16} /></span>
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </>
  );
}

export default function AppShell() {
  const { user, profile, signOut, updateProfile } = useAuth();
  const [collapsed, setCollapsed]   = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();

  // Derive theme from profile (single source of truth); fallback to dark
  const theme = profile?.theme || 'dark';

  // Keep <html data-theme> in sync whenever it changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    updateProfile({ theme: next });
  }, [theme, updateProfile]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/auth');
  }, [signOut, navigate]);

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Desktop sidebar */}
      <aside className="app-sidebar" style={{ position: 'relative' }}>
        <SidebarInner collapsed={collapsed} profile={profile} user={user} onSignOut={handleSignOut} />
        <button
          onClick={() => setCollapsed(c => !c)}
          className="btn btn-ghost btn-icon"
          style={{ position: 'absolute', top: 14, right: -14, background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '50%', width: 28, height: 28, zIndex: 10, boxShadow: 'var(--shadow-soft)' }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </aside>

      {/* Header */}
      <header className="app-header">
        <button
          className="btn btn-ghost btn-icon mobile-only"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
          <button onClick={toggleTheme} className="btn btn-ghost btn-icon" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <NavLink to="/settings" className="btn btn-ghost btn-icon" aria-label="Settings">
            <Settings size={18} />
          </NavLink>
        </div>
      </header>

      {/* Main */}
      <main className="app-main">
        <Outlet />
      </main>

      {/* Bottom nav — mobile */}
      <nav className="bottom-nav" role="navigation" aria-label="Main navigation">
        {BOTTOM_NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 999, display: 'flex' }}
          onClick={() => setMobileOpen(false)}
        >
          <div
            style={{ width: 260, background: 'var(--color-surface)', height: '100%', padding: 'var(--spacing-md)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)', borderRight: '1px solid var(--color-border)', animation: 'slideInLeft 200ms ease', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-sm)' }}>
              <span style={{ fontWeight: 900, fontSize: 'var(--font-size-lg)' }}>StudyOS</span>
              <button className="btn btn-ghost btn-icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {NAV.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <span className="nav-icon"><Icon size={18} /></span>
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      <style>{`
        .mobile-only { display: none !important; }
        @media (max-width: 768px) { .mobile-only { display: flex !important; } }
      `}</style>
    </div>
  );
}
