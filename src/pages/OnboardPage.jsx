import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

const STEPS = ['Welcome', 'Profile', 'Goals', 'Done'];

export default function OnboardPage() {
  const { user, profile, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: profile?.full_name || '',
    target_exam: 'JEE Advanced',
    exam_date: '',
    target_rank: '',
    daily_goal_hours: 8,
    preparation_start: new Date().toISOString().slice(0, 10),
  });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleFinish = async () => {
    setSaving(true);
    const { error } = await updateProfile({
      ...form,
      target_rank: form.target_rank ? parseInt(form.target_rank) : null,
      daily_goal_hours: parseFloat(form.daily_goal_hours),
      onboarded: true
    });
    if (!error) {
      toast.success('Welcome to StudyOS! 🚀');
      navigate('/dashboard');
    } else {
      toast.error(error.message);
    }
    setSaving(false);
  };

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--color-bg)', padding: 'var(--spacing-lg)', position: 'relative', overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '50vw', height: '50vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,99,255,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '40vw', height: '40vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,0.07) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 520, animation: 'slideUp 400ms ease' }}>
        {/* Progress */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 'var(--spacing-xl)', justifyContent: 'center' }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ height: 4, borderRadius: 2, flex: 1, maxWidth: 80, background: i <= step ? 'var(--color-accent)' : 'var(--color-surface-3)', transition: 'background 300ms' }} />
          ))}
        </div>

        <div className="card" style={{ borderRadius: 'var(--radius-xl)', padding: 'var(--spacing-xl)' }}>
          {step === 0 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ width: 72, height: 72, borderRadius: 'var(--radius-lg)', background: 'linear-gradient(135deg, #6C63FF, #A78BFA)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 900, color: 'white', margin: '0 auto var(--spacing-lg)', boxShadow: '0 12px 40px rgba(108,99,255,0.4)', animation: 'float 2s ease-in-out infinite' }}>S</div>
              <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginBottom: 'var(--spacing-sm)' }}>Welcome to StudyOS</h1>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-md)', lineHeight: 1.6, marginBottom: 'var(--spacing-xl)' }}>
                The Operating System for Serious JEE Aspirants.<br />
                Let's set up your profile to personalize your experience.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
                {[
                  { icon: '📊', label: 'Track Progress' },
                  { icon: '📝', label: 'Log Mistakes' },
                  { icon: '🔄', label: 'Spaced Revision' },
                  { icon: '📈', label: 'Smart Insights' },
                ].map(f => (
                  <div key={f.label} style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-md)', textAlign: 'center' }}>
                    <div style={{ fontSize: 24, marginBottom: 4 }}>{f.icon}</div>
                    <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700 }}>{f.label}</div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={() => setStep(1)}>Get Started →</button>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, marginBottom: 'var(--spacing-lg)' }}>About You</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                <div className="form-group">
                  <label className="form-label">Your Name *</label>
                  <input placeholder="Rahul Sharma" value={form.full_name} onChange={set('full_name')} autoFocus style={{ fontSize: 'var(--font-size-md)' }} />
                </div>
                <div className="form-group">
                  <label className="form-label">Primary Target Exam</label>
                  <select value={form.target_exam} onChange={set('target_exam')}>
                    {['JEE Advanced', 'JEE Main', 'BITSAT', 'WBJEE', 'Other'].map(e => <option key={e}>{e}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginTop: 'var(--spacing-md)' }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(0)}>Back</button>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { if (!form.full_name.trim()) { toast.error('Please enter your name'); return; } setStep(2); }}>Next →</button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 800, marginBottom: 'var(--spacing-lg)' }}>Your Goals</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                <div className="form-group">
                  <label className="form-label">Exam Date (approx.)</label>
                  <input type="date" value={form.exam_date} onChange={set('exam_date')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target AIR Rank</label>
                  <input type="number" placeholder="e.g. 500" value={form.target_rank} onChange={set('target_rank')} />
                </div>
                <div className="form-group">
                  <label className="form-label">Daily Study Goal: <strong style={{ color: 'var(--color-accent)' }}>{form.daily_goal_hours} hours</strong></label>
                  <input type="range" min={2} max={16} step={0.5} value={form.daily_goal_hours} onChange={set('daily_goal_hours')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
                    <span>2h (Casual)</span><span>8h (Serious)</span><span>16h (Intensive)</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginTop: 'var(--spacing-md)' }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep(1)}>Back</button>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setStep(3)}>Next →</button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 64, marginBottom: 'var(--spacing-md)', animation: 'bounceIn 600ms ease' }}>🚀</div>
              <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, marginBottom: 'var(--spacing-sm)' }}>You're all set, {form.full_name.split(' ')[0]}!</h2>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-md)', marginBottom: 'var(--spacing-xl)', lineHeight: 1.6 }}>
                StudyOS is ready. Track your study sessions, log mistakes, plan revisions, and crush {form.target_exam}.
              </p>
              <div style={{ background: 'linear-gradient(135deg, rgba(108,99,255,0.1), rgba(167,139,250,0.05))', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 'var(--radius-lg)', padding: 'var(--spacing-lg)', marginBottom: 'var(--spacing-xl)', textAlign: 'left' }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Your Profile</div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div>🎯 Target: <strong>{form.target_exam}</strong>{form.target_rank ? ` — AIR ${form.target_rank}` : ''}</div>
                  {form.exam_date && <div>📅 Exam Date: <strong>{new Date(form.exam_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</strong></div>}
                  <div>⏰ Daily Goal: <strong>{form.daily_goal_hours} hours/day</strong></div>
                </div>
              </div>
              <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleFinish} disabled={saving}>
                {saving ? <><span className="spinner" /> Setting up...</> : '🚀 Launch StudyOS'}
              </button>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: 'var(--spacing-md)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
          Step {step + 1} of {STEPS.length} — {STEPS[step]}
        </div>
      </div>
    </div>
  );
}
