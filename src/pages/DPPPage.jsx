import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Search, Trash2, Edit, CheckCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };
const DPP_TYPES = ['dpp', 'module', 'assignment', 'practice_sheet', 'test_paper'];
const STATUSES = ['pending', 'in_progress', 'done', 'skipped'];
const STATUS_COLORS = { pending: 'var(--color-warning)', in_progress: 'var(--color-info)', done: 'var(--color-success)', skipped: 'var(--color-text-tertiary)' };
const STATUS_BADGES = { pending: 'badge-warning', in_progress: 'badge-info', done: 'badge-success', skipped: '' };

function DPPModal({ dpp, onClose, onSave }) {
  const [form, setForm] = useState({
    title: '', type: 'dpp', subject: 'Physics', chapter: '', topic: '',
    source: '', total_questions: '', attempted: 0, correct: 0, wrong: 0,
    status: 'pending', difficulty: 'medium', due_date: '', remarks: '',
    ...dpp
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const setNum = k => e => setForm(f => ({ ...f, [k]: e.target.value === '' ? '' : Number(e.target.value) }));

  const scorePct = form.total_questions > 0 && form.correct !== '' ? Math.round((Number(form.correct) / Number(form.total_questions)) * 100) : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{dpp?.id ? 'Edit DPP' : '📋 Add DPP / Module'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input placeholder="e.g. Kinematics DPP 3, Module 5" value={form.title} onChange={set('title')} autoFocus />
          </div>

          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Type</label>
              <select value={form.type} onChange={set('type')}>
                {DPP_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select value={form.subject} onChange={set('subject')}>
                {SUBJECTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select value={form.difficulty} onChange={set('difficulty')}>
                {['easy', 'medium', 'hard'].map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
              </select>
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Chapter</label>
              <input placeholder="Chapter name" value={form.chapter} onChange={set('chapter')} />
            </div>
            <div className="form-group">
              <label className="form-label">Source</label>
              <input placeholder="e.g. Allen, FIITJEE, HC Verma" value={form.source} onChange={set('source')} />
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select value={form.status} onChange={set('status')}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" value={form.due_date?.slice?.(0, 10) || ''} onChange={set('due_date')} />
            </div>
          </div>

          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Total Questions</label>
              <input type="number" placeholder="30" value={form.total_questions} onChange={setNum('total_questions')} min={0} />
            </div>
            <div className="form-group">
              <label className="form-label">Attempted</label>
              <input type="number" placeholder="0" value={form.attempted} onChange={setNum('attempted')} min={0} />
            </div>
            <div className="form-group">
              <label className="form-label">Correct</label>
              <input type="number" placeholder="0" value={form.correct} onChange={setNum('correct')} min={0} />
            </div>
          </div>

          {scorePct !== null && (
            <div style={{ background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-accent)' }}>
              Score: {scorePct}% · Attempted: {form.attempted}/{form.total_questions}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Remarks</label>
            <textarea placeholder="Quick notes about this DPP..." value={form.remarks} onChange={set('remarks')} rows={2} style={{ resize: 'vertical' }} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => form.title.trim() && onSave({
            ...form,
            score_percentage: scorePct,
            completed_date: form.status === 'done' ? format(new Date(), 'yyyy-MM-dd') : null
          })}>
            {dpp?.id ? 'Save' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DPPCard({ dpp, onEdit, onDelete, onUpdateStatus }) {
  const color = SUBJECT_COLORS[dpp.subject] || 'var(--color-accent)';
  const diffColor = { easy: 'var(--color-success)', medium: 'var(--color-warning)', hard: 'var(--color-danger)' };
  const pct = dpp.score_percentage ?? (dpp.total_questions > 0 && dpp.correct !== null ? Math.round((dpp.correct / dpp.total_questions) * 100) : null);

  return (
    <div className="card card-sm" style={{ borderLeft: `3px solid ${STATUS_COLORS[dpp.status]}` }}>
      <div className="flex-between gap-sm">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)', marginBottom: 4 }} className="truncate">{dpp.title}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge" style={{ background: `${color}20`, color }}>{dpp.subject}</span>
            <span className="badge" style={{ background: 'var(--color-surface-3)', color: 'var(--color-text-secondary)' }}>{dpp.type?.replace(/_/g,' ')}</span>
            <span className={`badge ${STATUS_BADGES[dpp.status]}`}>{dpp.status?.replace(/_/g,' ')}</span>
            <span style={{ fontSize: 10, color: diffColor[dpp.difficulty] || 'var(--color-text-tertiary)', fontWeight: 700 }}>{dpp.difficulty}</span>
            {dpp.chapter && <span style={{ fontSize: 10, color: 'var(--color-text-secondary)' }}>{dpp.chapter}</span>}
            {dpp.source && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>{dpp.source}</span>}
            {dpp.due_date && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>Due {format(new Date(dpp.due_date), 'dd MMM')}</span>}
          </div>

          {/* Progress bar */}
          {dpp.total_questions > 0 && dpp.status !== 'pending' && (
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
                  {dpp.attempted || 0}/{dpp.total_questions} attempted
                  {dpp.correct !== null && dpp.correct !== undefined ? ` · ${dpp.correct} correct` : ''}
                </span>
                {pct !== null && <span style={{ fontSize: 10, fontWeight: 700, color: pct >= 60 ? 'var(--color-success)' : pct >= 40 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{pct}%</span>}
              </div>
              <div className="progress-bar progress-sm">
                <div className="progress-fill" style={{ width: `${dpp.attempted && dpp.total_questions ? Math.round((dpp.attempted/dpp.total_questions)*100) : 0}%`, background: color }} />
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 4, flexShrink: 0, flexDirection: 'column', alignItems: 'flex-end' }}>
          {dpp.status !== 'done' && (
            <button className="btn btn-primary btn-sm" onClick={() => onUpdateStatus(dpp, 'done')} style={{ whiteSpace: 'nowrap' }}>
              <CheckCircle size={11} /> Done
            </button>
          )}
          {dpp.status === 'pending' && (
            <button className="btn btn-secondary btn-sm" onClick={() => onUpdateStatus(dpp, 'in_progress')}>
              Start
            </button>
          )}
          <div style={{ display: 'flex', gap: 2 }}>
            <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => onEdit(dpp)}><Edit size={12} /></button>
            <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => onDelete(dpp.id)}><Trash2 size={12} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DPPPage() {
  const { user } = useAuth();
  const [dpps, setDpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editDpp, setEditDpp] = useState(null);
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');

  const fetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let q = db.dpps().select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (filterSubject) q = q.eq('subject', filterSubject);
    if (filterStatus) q = q.eq('status', filterStatus);
    if (filterType) q = q.eq('type', filterType);
    const { data } = await q;
    if (data) setDpps(data);
    setLoading(false);
  }, [user, filterSubject, filterStatus, filterType]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        await db.dpps().update(rest).eq('id', id).eq('user_id', user.id);
        toast.success('Updated');
      } else {
        await db.dpps().insert({ ...form, user_id: user.id });
        toast.success('Added! 📋');
      }
      setShowModal(false);
      setEditDpp(null);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    await db.dpps().delete().eq('id', id).eq('user_id', user.id);
    setDpps(ds => ds.filter(d => d.id !== id));
    toast.success('Deleted');
  };

  const handleUpdateStatus = async (dpp, newStatus) => {
    await db.dpps().update({ status: newStatus, completed_date: newStatus === 'done' ? format(new Date(), 'yyyy-MM-dd') : null }).eq('id', dpp.id).eq('user_id', user.id);
    setDpps(ds => ds.map(d => d.id === dpp.id ? { ...d, status: newStatus } : d));
    if (newStatus === 'done') toast.success('Completed! ✅');
  };

  const filtered = dpps.filter(d =>
    (!search || d.title.toLowerCase().includes(search.toLowerCase()) || (d.chapter || '').toLowerCase().includes(search.toLowerCase()))
  );

  const stats = {
    total: dpps.length,
    done: dpps.filter(d => d.status === 'done').length,
    pending: dpps.filter(d => d.status === 'pending').length,
    inProgress: dpps.filter(d => d.status === 'in_progress').length,
  };

  const pieData = [
    { name: 'Done', value: stats.done, color: 'var(--color-success)' },
    { name: 'In Progress', value: stats.inProgress, color: 'var(--color-info)' },
    { name: 'Pending', value: stats.pending, color: 'var(--color-warning)' },
    { name: 'Skipped', value: dpps.filter(d => d.status === 'skipped').length, color: 'var(--color-text-tertiary)' },
  ].filter(d => d.value > 0);

  const subjectData = SUBJECTS.map(s => ({
    subject: s,
    done: dpps.filter(d => d.subject === s && d.status === 'done').length,
    pending: dpps.filter(d => d.subject === s && d.status !== 'done').length,
    color: SUBJECT_COLORS[s]
  }));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">DPP Tracker</h1>
          <p className="page-subtitle">{stats.done}/{stats.total} completed · {stats.inProgress} in progress</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditDpp(null); setShowModal(true); }}>
          <Plus size={16} /> Add DPP
        </button>
      </div>

      {/* Stats + mini charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card">
          <div className="stat-label">Total</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-success)' }}>Completed</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.done}</div>
          {stats.total > 0 && <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{Math.round(stats.done/stats.total*100)}%</div>}
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(96,165,250,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-info)' }}>In Progress</div>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.inProgress}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(251,191,36,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-warning)' }}>Pending</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.pending}</div>
        </div>
      </div>

      {/* Progress bar */}
      {stats.total > 0 && (
        <div className="card" style={{ marginBottom: 'var(--spacing-xl)', padding: 'var(--spacing-md) var(--spacing-lg)' }}>
          <div className="flex-between mb-sm">
            <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>Overall Completion</span>
            <span style={{ fontWeight: 800, color: 'var(--color-accent)' }}>{Math.round(stats.done/stats.total*100)}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.round(stats.done/stats.total*100)}%` }} />
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-lg)', marginTop: 8 }}>
            {subjectData.map(s => (
              <div key={s.subject} style={{ flex: 1 }}>
                <div style={{ fontSize: 10, color: SUBJECT_COLORS[s.subject] || 'var(--color-accent)', fontWeight: 700, marginBottom: 3 }}>{s.subject}</div>
                <div className="progress-bar progress-sm">
                  <div className="progress-fill" style={{ width: `${s.done + s.pending > 0 ? Math.round(s.done/(s.done+s.pending)*100) : 0}%`, background: SUBJECT_COLORS[s.subject] || 'var(--color-accent)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-wrap" style={{ width: 220 }}>
          <Search size={14} className="search-icon" />
          <input placeholder="Search DPPs..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
          <option value="">All Subjects</option>
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 130 }}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ width: 130 }}>
          <option value="">All Types</option>
          {DPP_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <div className="empty-state-title">{search ? 'No DPPs found' : 'No DPPs added yet'}</div>
          <div className="empty-state-desc">Track your daily practice problems, modules, and assignments here</div>
          {!search && <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add First DPP</button>}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {filtered.map(dpp => (
            <DPPCard key={dpp.id} dpp={dpp}
              onEdit={d => { setEditDpp(d); setShowModal(true); }}
              onDelete={handleDelete}
              onUpdateStatus={handleUpdateStatus}
            />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditDpp(null); setShowModal(true); }}>＋</button>

      {showModal && (
        <DPPModal dpp={editDpp} onClose={() => { setShowModal(false); setEditDpp(null); }} onSave={handleSave} />
      )}
    </div>
  );
}
