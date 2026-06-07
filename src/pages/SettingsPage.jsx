import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { storage } from '@/lib/supabase';
import toast from 'react-hot-toast';
import { User, Palette, Lock, LogOut, Camera } from 'lucide-react';

export default function SettingsPage() {
  const { user, profile, settings, updateProfile, updateSettings, signOut, resetPassword } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileForm, setProfileForm] = useState({
    full_name: profile?.full_name || '',
    target_exam: profile?.target_exam || 'JEE Advanced',
    target_rank: profile?.target_rank || '',
    exam_date: profile?.exam_date || '',
    daily_goal_hours: profile?.daily_goal_hours || 8,
    timezone: profile?.timezone || 'Asia/Kolkata',
  });
  const [settingsForm, setSettingsForm] = useState({
    accent_color: settings?.accent_color || '#6C63FF',
    font_size: settings?.font_size || 'medium',
    compact_mode: settings?.compact_mode || false,
    show_motivational_quotes: settings?.show_motivational_quotes !== false,
    daily_goal_minutes: settings?.daily_goal_minutes || 480,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const setP = k => e => setProfileForm(f => ({ ...f, [k]: e.target.value }));
  const setS = k => e => setSettingsForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const handleProfileSave = async () => {
    setSaving(true);
    const { error } = await updateProfile({ ...profileForm, daily_goal_hours: parseFloat(profileForm.daily_goal_hours), target_rank: profileForm.target_rank ? parseInt(profileForm.target_rank) : null });
    if (!error) toast.success('Profile saved!');
    else toast.error(error.message);
    setSaving(false);
  };

  const handleSettingsSave = async () => {
    setSaving(true);
    const { error } = await updateSettings({ ...settingsForm, daily_goal_minutes: parseInt(settingsForm.daily_goal_minutes) });
    if (!error) toast.success('Settings saved!');
    else toast.error(error.message);
    setSaving(false);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/avatar.${ext}`;
      await storage.avatars().upload(path, file, { upsert: true });
      const { data: { publicUrl } } = storage.avatars().getPublicUrl(path);
      await updateProfile({ avatar_url: publicUrl });
      toast.success('Avatar updated!');
    } catch (e) { toast.error(e.message); }
    setUploading(false);
  };

  const handlePasswordReset = async () => {
    const { error } = await resetPassword(user.email);
    if (!error) toast.success('Password reset email sent!');
    else toast.error(error.message);
  };

  const ACCENT_COLORS = ['#6C63FF','#38BDF8','#34D399','#F472B6','#FBBF24','#F87171','#A78BFA','#FB923C'];

  const applyAccentPreview = (hex) => {
    const root = document.documentElement;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const clamp = v => Math.min(255, Math.max(0, v));
    const toHex = v => clamp(v).toString(16).padStart(2, '0');
    root.style.setProperty('--color-accent', hex);
    root.style.setProperty('--color-accent-dim', `rgba(${r}, ${g}, ${b}, 0.15)`);
    root.style.setProperty('--color-accent-hover', `#${toHex(r + 15)}${toHex(g + 15)}${toHex(b + 15)}`);
    root.style.setProperty('--color-accent-active', `#${toHex(r - 30)}${toHex(g - 30)}${toHex(b - 30)}`);
    root.style.setProperty('--color-accent-glow', `rgba(${r}, ${g}, ${b}, 0.35)`);
    root.style.setProperty('--shadow-accent', `0 4px 24px rgba(${r}, ${g}, ${b}, 0.3)`);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 680, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account and preferences</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 'var(--spacing-xl)', alignItems: 'flex-start' }}>
        {/* Sidebar */}
        <div style={{ width: 160, flexShrink: 0 }}>
          {[
            { v: 'profile', l: 'Profile', icon: <User size={14} /> },
            { v: 'appearance', l: 'Appearance', icon: <Palette size={14} /> },
            { v: 'account', l: 'Account', icon: <Lock size={14} /> },
          ].map(({v,l,icon}) => (
            <button key={v} className={`nav-item ${activeTab===v?'active':''}`} style={{ width: '100%', marginBottom: 2 }} onClick={() => setActiveTab(v)}>
              <span className="nav-icon">{icon}</span>
              <span>{l}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1 }}>
          {activeTab === 'profile' && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
              <h3 style={{ fontWeight: 800 }}>Profile Settings</h3>

              {/* Avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-lg)' }}>
                <div style={{ position: 'relative' }}>
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Avatar" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--color-border)' }} />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #6C63FF, #A78BFA)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 900, color: 'white' }}>
                      {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <label style={{ position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, background: 'var(--color-accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid var(--color-surface)' }}>
                    <Camera size={10} style={{ color: 'white' }} />
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
                  </label>
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{profile?.full_name || 'Unnamed'}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{user?.email}</div>
                  {uploading && <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-accent)' }}>Uploading...</div>}
                </div>
              </div>

              <div className="divider" />

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input value={profileForm.full_name} onChange={setP('full_name')} placeholder="Your name" />
              </div>
              <div className="form-group">
                <label className="form-label">Target Exam</label>
                <select value={profileForm.target_exam} onChange={setP('target_exam')}>
                  {['JEE Advanced','JEE Main','BITSAT','WBJEE','Other'].map(e => <option key={e}>{e}</option>)}
                </select>
              </div>
              <div className="input-row">
                <div className="form-group">
                  <label className="form-label">Target Rank</label>
                  <input type="number" placeholder="e.g. 500" value={profileForm.target_rank} onChange={setP('target_rank')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Exam Date</label>
                  <input type="date" value={profileForm.exam_date?.slice?.(0,10) || ''} onChange={setP('exam_date')} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Daily Study Goal (hours): <strong style={{ color: 'var(--color-accent)' }}>{profileForm.daily_goal_hours}h</strong></label>
                <input type="range" min={1} max={16} step={0.5} value={profileForm.daily_goal_hours} onChange={setP('daily_goal_hours')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
              </div>
              <button className="btn btn-primary" onClick={handleProfileSave} disabled={saving} style={{ alignSelf: 'flex-start' }}>
                {saving ? <><span className="spinner" /> Saving...</> : 'Save Profile'}
              </button>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
              <h3 style={{ fontWeight: 800 }}>Appearance</h3>

              <div className="form-group">
                <label className="form-label">Accent Color</label>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {ACCENT_COLORS.map(c => (
                    <div key={c} onClick={() => { setSettingsForm(f => ({ ...f, accent_color: c })); applyAccentPreview(c); }} style={{ width: 32, height: 32, borderRadius: '50%', background: c, cursor: 'pointer', border: settingsForm.accent_color === c ? '3px solid white' : '2px solid transparent', boxShadow: settingsForm.accent_color === c ? `0 0 0 2px ${c}` : 'none', transition: 'all 150ms' }} />
                  ))}
                </div>
                <div className="form-hint">Save to apply your accent color</div>
              </div>

              <div className="form-group">
                <label className="form-label">Font Size</label>
                <select value={settingsForm.font_size} onChange={setS('font_size')}>
                  <option value="small">Small</option>
                  <option value="medium">Medium (Default)</option>
                  <option value="large">Large</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>Compact Mode</div>
                  <div className="form-hint">Reduce spacing for more content</div>
                </div>
                <label style={{ position: 'relative', width: 44, height: 24, cursor: 'pointer' }}>
                  <input type="checkbox" checked={settingsForm.compact_mode} onChange={setS('compact_mode')} style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{ position: 'absolute', inset: 0, borderRadius: 12, background: settingsForm.compact_mode ? 'var(--color-accent)' : 'var(--color-surface-3)', transition: 'background 200ms' }}>
                    <span style={{ position: 'absolute', left: settingsForm.compact_mode ? 22 : 2, top: 2, width: 20, height: 20, borderRadius: '50%', background: 'white', transition: 'left 200ms', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)' }}>Motivational Quotes</div>
                  <div className="form-hint">Show quotes on dashboard</div>
                </div>
                <label style={{ position: 'relative', width: 44, height: 24, cursor: 'pointer' }}>
                  <input type="checkbox" checked={settingsForm.show_motivational_quotes} onChange={setS('show_motivational_quotes')} style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{ position: 'absolute', inset: 0, borderRadius: 12, background: settingsForm.show_motivational_quotes ? 'var(--color-accent)' : 'var(--color-surface-3)', transition: 'background 200ms' }}>
                    <span style={{ position: 'absolute', left: settingsForm.show_motivational_quotes ? 22 : 2, top: 2, width: 20, height: 20, borderRadius: '50%', background: 'white', transition: 'left 200ms', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
                  </span>
                </label>
              </div>

              <button className="btn btn-primary" onClick={handleSettingsSave} disabled={saving} style={{ alignSelf: 'flex-start' }}>
                {saving ? <><span className="spinner" /> Saving...</> : 'Save Appearance'}
              </button>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
              <h3 style={{ fontWeight: 800 }}>Account</h3>

              <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-md)' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 600 }}>Signed in as</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>{user?.email}</div>
              </div>

              <div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Change Password</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 12 }}>A password reset link will be sent to your email.</div>
                <button className="btn btn-secondary" onClick={handlePasswordReset}>
                  <Lock size={14} /> Send Reset Email
                </button>
              </div>

              <div className="divider" />

              <div>
                <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--color-danger)' }}>Sign Out</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 12 }}>You will be redirected to the login page.</div>
                <button className="btn btn-danger" onClick={signOut}>
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
