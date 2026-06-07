import { useState, useEffect, useCallback } from 'react';
import { db, storage } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Search, Trash2, Edit, Upload, RefreshCw, TrendingUp } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const MISTAKE_TYPES = [
  { value: 'conceptual', label: '💡 Conceptual', desc: 'Wrong understanding of concept' },
  { value: 'calculation', label: '🔢 Calculation', desc: 'Arithmetic or algebra error' },
  { value: 'silly', label: '🤦 Silly Mistake', desc: 'Careless error' },
  { value: 'formula', label: '📐 Formula', desc: 'Wrong formula applied' },
  { value: 'time_management', label: '⏱ Time Management', desc: 'Spent too much/little time' },
  { value: 'guessing', label: '🎲 Guessing', desc: 'Guessed without knowledge' },
  { value: 'reading', label: '📖 Misread', desc: 'Misread the question' },
  { value: 'other', label: '❓ Other', desc: 'Other type' },
];
const DIFFICULTIES = ['easy', 'medium', 'hard', 'very_hard'];
const REVISION_STATUSES = ['pending', 'revised_once', 'revised_twice', 'mastered'];

const TYPE_COLORS = {
  conceptual: '#6C63FF', calculation: '#F472B6', silly: '#FBBF24',
  formula: '#38BDF8', time_management: '#34D399', guessing: '#F87171',
  reading: '#A78BFA', other: '#9CA3AF'
};

function MistakeModal({ mistake, onClose, onSave }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    subject: 'Physics', chapter: '', topic: '', source: '',
    question_text: '', difficulty: 'medium', mistake_type: 'conceptual',
    correct_approach: '', wrong_approach: '', learning_notes: '',
    revision_status: 'pending', confidence_level: 1, tags: '',
    ...mistake,
    tags: Array.isArray(mistake?.tags) ? mistake.tags.join(', ') : (mistake?.tags || '')
  });
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState(mistake?.question_image_url || null);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await storage.mistakes().upload(path, file, { upsert: true });
      if (uploadErr) throw uploadErr;
      const { data: { publicUrl } } = storage.mistakes().getPublicUrl(path);
      setForm(f => ({ ...f, question_image_url: publicUrl }));
      setImagePreview(publicUrl);
      toast.success('Image uploaded');
    } catch (e) {
      toast.error('Upload failed: ' + e.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => {
    if (!form.chapter.trim()) { toast.error('Chapter is required'); return; }
    if (!form.mistake_type) { toast.error('Mistake type is required'); return; }
    onSave({
      ...form,
      confidence_level: parseInt(form.confidence_level),
      tags: typeof form.tags === 'string' ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : form.tags
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800, fontSize: 'var(--font-size-lg)' }}>
            {mistake?.id ? 'Edit Mistake' : '📝 Log Mistake'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select value={form.subject} onChange={set('subject')}>
                {SUBJECTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Chapter *</label>
              <input placeholder="e.g. Kinematics" value={form.chapter} onChange={set('chapter')} autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Topic</label>
              <input placeholder="e.g. Projectile Motion" value={form.topic} onChange={set('topic')} />
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Source</label>
              <input placeholder="e.g. JEE 2023 Paper 1, Module 3" value={form.source} onChange={set('source')} />
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select value={form.difficulty} onChange={set('difficulty')}>
                {DIFFICULTIES.map(d => <option key={d} value={d}>{d.replace('_',' ').toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Question / Problem</label>
            <textarea placeholder="Describe the question or paste it here..." value={form.question_text} onChange={set('question_text')} rows={3} style={{ resize: 'vertical' }} />
          </div>

          {/* Image upload */}
          <div className="form-group">
            <label className="form-label">Question Image (optional)</label>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center' }}>
              <label style={{ cursor: 'pointer' }}>
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                <div className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {uploading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <Upload size={14} />}
                  {uploading ? 'Uploading...' : 'Upload Image'}
                </div>
              </label>
              {imagePreview && (
                <div style={{ position: 'relative' }}>
                  <img src={imagePreview} alt="Question" style={{ height: 48, borderRadius: 'var(--radius-sm)', objectFit: 'cover', border: '1px solid var(--color-border)' }} />
                  <button onClick={() => { setImagePreview(null); setForm(f => ({ ...f, question_image_url: null })); }} style={{ position: 'absolute', top: -6, right: -6, background: 'var(--color-danger)', color: 'white', borderRadius: '50%', width: 18, height: 18, fontSize: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer' }}>✕</button>
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Mistake Type *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 'var(--spacing-sm)' }}>
              {MISTAKE_TYPES.map(mt => (
                <div
                  key={mt.value}
                  onClick={() => setForm(f => ({ ...f, mistake_type: mt.value }))}
                  style={{
                    padding: '8px 12px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: '1px solid',
                    borderColor: form.mistake_type === mt.value ? 'var(--color-accent)' : 'var(--color-border)',
                    background: form.mistake_type === mt.value ? 'var(--color-accent-dim)' : 'var(--color-surface-2)',
                    transition: 'all 150ms ease'
                  }}
                  role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setForm(f => ({ ...f, mistake_type: mt.value }))}
                >
                  <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{mt.label}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{mt.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Wrong Approach</label>
              <textarea placeholder="What did you do wrong?" value={form.wrong_approach} onChange={set('wrong_approach')} rows={3} style={{ resize: 'vertical' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Correct Approach</label>
              <textarea placeholder="What's the right way?" value={form.correct_approach} onChange={set('correct_approach')} rows={3} style={{ resize: 'vertical' }} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Learning Notes</label>
            <textarea placeholder="Key takeaway, formula to remember, concept to review..." value={form.learning_notes} onChange={set('learning_notes')} rows={2} style={{ resize: 'vertical' }} />
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Revision Status</label>
              <select value={form.revision_status} onChange={set('revision_status')}>
                {REVISION_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Confidence Level (1–5)</label>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center', marginTop: 4 }}>
                {[1,2,3,4,5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, confidence_level: n }))}
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid', cursor: 'pointer', fontWeight: 800, fontSize: 'var(--font-size-sm)', transition: 'all 150ms ease',
                      borderColor: form.confidence_level >= n ? 'var(--color-accent)' : 'var(--color-border)',
                      background: form.confidence_level >= n ? 'var(--color-accent)' : 'transparent',
                      color: form.confidence_level >= n ? 'white' : 'var(--color-text-tertiary)'
                    }}
                  >{n}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Tags</label>
            <input placeholder="important, jee2024, calculus" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={set('tags')} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {mistake?.id ? 'Save Changes' : '📝 Log Mistake'}
          </button>
        </div>
      </div>
    </div>
  );
}

function MistakeCard({ mistake, onEdit, onDelete, onRevise }) {
  const typeInfo = MISTAKE_TYPES.find(t => t.value === mistake.mistake_type);
  const subjectColor = { Physics: 'var(--color-physics)', Chemistry: 'var(--color-chemistry)', Mathematics: 'var(--color-mathematics)' };
  const diffBadge = { easy: 'badge-success', medium: 'badge-warning', hard: 'badge-danger', very_hard: 'badge-danger' };
  const revBadge = { pending: 'badge-danger', revised_once: 'badge-warning', revised_twice: 'badge-info', mastered: 'badge-success' };

  return (
    <div className="card" style={{ borderLeft: `3px solid ${subjectColor[mistake.subject] || 'var(--color-accent)'}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--spacing-sm)' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', flexWrap: 'wrap', marginBottom: 6 }}>
            <span style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)', color: subjectColor[mistake.subject] }}>{mistake.subject}</span>
            <span style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>›</span>
            <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>{mistake.chapter}</span>
            {mistake.topic && <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)' }}>· {mistake.topic}</span>}
          </div>

          {mistake.question_text && (
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 8, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
              {mistake.question_text}
            </p>
          )}

          {mistake.question_image_url && (
            <img src={mistake.question_image_url} alt="Question" style={{ maxHeight: 80, borderRadius: 'var(--radius-xs)', marginBottom: 8, objectFit: 'cover', border: '1px solid var(--color-border)' }} />
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className={`badge ${diffBadge[mistake.difficulty]}`}>{mistake.difficulty?.replace('_', ' ')}</span>
            <span className="badge" style={{ background: `${TYPE_COLORS[mistake.mistake_type]}20`, color: TYPE_COLORS[mistake.mistake_type] }}>
              {typeInfo?.label}
            </span>
            <span className={`badge ${revBadge[mistake.revision_status]}`}>{mistake.revision_status?.replace(/_/g, ' ')}</span>
            {mistake.source && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>{mistake.source}</span>}
          </div>

          {/* Confidence */}
          <div style={{ display: 'flex', gap: 3, marginTop: 8 }}>
            {[1,2,3,4,5].map(n => (
              <div key={n} style={{ width: 6, height: 6, borderRadius: '50%', background: n <= mistake.confidence_level ? 'var(--color-accent)' : 'var(--color-surface-3)' }} />
            ))}
            <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginLeft: 4 }}>confidence</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 4, flexShrink: 0, flexDirection: 'column' }}>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => onEdit(mistake)} aria-label="Edit"><Edit size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-info)' }} onClick={() => onRevise(mistake)} aria-label="Mark revised" title="Mark as revised"><RefreshCw size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => onDelete(mistake.id)} aria-label="Delete"><Trash2 size={14} /></button>
        </div>
      </div>

      {(mistake.correct_approach || mistake.learning_notes) && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--color-border)' }}>
          {mistake.correct_approach && (
            <div style={{ marginBottom: 4 }}>
              <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-success)', letterSpacing: '0.04em' }}>✓ Correct: </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{mistake.correct_approach}</span>
            </div>
          )}
          {mistake.learning_notes && (
            <div>
              <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-warning)', letterSpacing: '0.04em' }}>💡 Note: </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{mistake.learning_notes}</span>
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
          {format(new Date(mistake.created_at), 'dd MMM yyyy')} · {mistake.revision_count} revision{mistake.revision_count !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
}

export default function MistakesPage() {
  const { user } = useAuth();
  const [mistakes, setMistakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMistake, setEditMistake] = useState(null);
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterRevision, setFilterRevision] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(false);

  const fetchMistakes = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let q = db.mistakes().select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (filterSubject) q = q.eq('subject', filterSubject);
    if (filterType) q = q.eq('mistake_type', filterType);
    if (filterRevision) q = q.eq('revision_status', filterRevision);
    const { data, error } = await q;
    if (!error && data) setMistakes(data);
    setLoading(false);
  }, [user, filterSubject, filterType, filterRevision]);

  useEffect(() => { fetchMistakes(); }, [fetchMistakes]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { error } = await db.mistakes().update(form).eq('id', form.id).eq('user_id', user.id);
        if (error) throw error;
        toast.success('Mistake updated');
      } else {
        const { error } = await db.mistakes().insert({ ...form, user_id: user.id });
        if (error) throw error;
        toast.success('Mistake logged! 📝');
      }
      setShowModal(false);
      setEditMistake(null);
      fetchMistakes();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this mistake entry?')) return;
    const { error } = await db.mistakes().delete().eq('id', id).eq('user_id', user.id);
    if (!error) { setMistakes(m => m.filter(x => x.id !== id)); toast.success('Deleted'); }
  };

  const handleRevise = async (mistake) => {
    const nextStatus = { pending: 'revised_once', revised_once: 'revised_twice', revised_twice: 'mastered', mastered: 'mastered' };
    const newStatus = nextStatus[mistake.revision_status];
    const { error } = await db.mistakes().update({
      revision_status: newStatus,
      revision_count: mistake.revision_count + 1,
      last_revised_at: new Date().toISOString()
    }).eq('id', mistake.id).eq('user_id', user.id);
    if (!error) {
      setMistakes(ms => ms.map(m => m.id === mistake.id ? { ...m, revision_status: newStatus, revision_count: m.revision_count + 1 } : m));
      toast.success(newStatus === 'mastered' ? '🏆 Marked as Mastered!' : '✅ Revision logged');
    }
  };

  const filtered = mistakes.filter(m =>
    !search || [m.chapter, m.topic, m.question_text, m.subject].some(f => (f || '').toLowerCase().includes(search.toLowerCase()))
  );

  // Analytics data
  const typeData = MISTAKE_TYPES.map(t => ({ name: t.label.split(' ').slice(1).join(' '), value: mistakes.filter(m => m.mistake_type === t.value).length, color: TYPE_COLORS[t.value] })).filter(d => d.value > 0);
  const subjectData = SUBJECTS.map(s => ({ name: s, value: mistakes.filter(m => m.subject === s).length, color: { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' }[s] })).filter(d => d.value > 0);
  const weakChapters = Object.entries(mistakes.reduce((acc, m) => { acc[m.chapter] = (acc[m.chapter] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mistake Logger</h1>
          <p className="page-subtitle">{mistakes.length} total · {mistakes.filter(m => m.revision_status === 'mastered').length} mastered · {mistakes.filter(m => m.revision_status === 'pending').length} pending</p>
        </div>
        <div className="page-actions">
          <button className={`btn btn-secondary`} onClick={() => setShowAnalytics(a => !a)}>
            <TrendingUp size={16} /> Analytics
          </button>
          <button className="btn btn-primary" onClick={() => { setEditMistake(null); setShowModal(true); }}>
            <Plus size={16} /> Log Mistake
          </button>
        </div>
      </div>

      {/* Analytics panel */}
      {showAnalytics && mistakes.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
          <div className="card">
            <div className="section-title mb-md">Mistake Types</div>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                    {typeData.map(d => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
              {typeData.slice(0,4).map(d => (
                <div key={d.name} className="flex-between">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div className="color-dot" style={{ background: d.color }} />
                    <span style={{ fontSize: 11, fontWeight: 600 }}>{d.name}</span>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700 }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-title mb-md">Subject Breakdown</div>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                  <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                  <Bar dataKey="value" radius={[4,4,0,0]}>
                    {subjectData.map(d => <Cell key={d.name} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="section-title mb-md">⚠️ Weak Chapters</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {weakChapters.map(([chapter, count], i) => (
                <div key={chapter} className="flex-between">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 20, height: 20, borderRadius: 4, background: 'var(--color-danger-dim)', color: 'var(--color-danger)', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>#{i+1}</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600 }} className="truncate">{chapter}</span>
                  </div>
                  <span className="badge badge-danger">{count}</span>
                </div>
              ))}
              {weakChapters.length === 0 && <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>No data yet</div>}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-wrap" style={{ width: 240 }}>
          <Search size={14} className="search-icon" />
          <input placeholder="Search mistakes..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
          <option value="">All Subjects</option>
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ width: 160 }}>
          <option value="">All Types</option>
          {MISTAKE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select value={filterRevision} onChange={e => setFilterRevision(e.target.value)} style={{ width: 150 }}>
          <option value="">All Statuses</option>
          {REVISION_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
        </select>
        {(search || filterSubject || filterType || filterRevision) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterSubject(''); setFilterType(''); setFilterRevision(''); }}>Clear</button>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 'var(--spacing-md)' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 180, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎯</div>
          <div className="empty-state-title">{search ? 'No mistakes found' : 'No mistakes logged yet'}</div>
          <div className="empty-state-desc">Track your mistakes to identify weak areas and improve faster</div>
          {!search && <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Log First Mistake</button>}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 'var(--spacing-md)' }}>
          {filtered.map(m => (
            <MistakeCard key={m.id} mistake={m}
              onEdit={m => { setEditMistake(m); setShowModal(true); }}
              onDelete={handleDelete}
              onRevise={handleRevise}
            />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditMistake(null); setShowModal(true); }}>＋</button>

      {showModal && (
        <MistakeModal
          mistake={editMistake}
          onClose={() => { setShowModal(false); setEditMistake(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
