import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, addDays, isPast, isToday, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };

// Spaced repetition intervals (days)
const SR_INTERVALS = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30, 6: 60, 7: 90 };

function RevisionModal({ revision, onClose, onSave }) {
  const [form, setForm] = useState({
    subject: 'Physics', chapter: '', topic: '',
    revision_number: 1,
    scheduled_date: format(new Date(), 'yyyy-MM-dd'),
    status: 'pending', notes: '', duration_minutes: '',
    confidence_before: 3, confidence_after: null,
    ...revision
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const computeNextDate = (revNum, confidenceAfter) => {
    const interval = SR_INTERVALS[Math.min(revNum + 1, 7)] || 90;
    const adjusted = confidenceAfter <= 2 ? Math.max(1, Math.floor(interval * 0.5)) : confidenceAfter >= 4 ? Math.ceil(interval * 1.5) : interval;
    return format(addDays(new Date(), adjusted), 'yyyy-MM-dd');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{revision?.id ? 'Edit Revision' : 'Plan Revision'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="input-row">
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
          </div>
          <div className="form-group">
            <label className="form-label">Topic (optional)</label>
            <input placeholder="Specific topic within chapter" value={form.topic} onChange={set('topic')} />
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Revision #</label>
              <input type="number" min={1} max={10} value={form.revision_number} onChange={set('revision_number')} />
            </div>
            <div className="form-group">
              <label className="form-label">Scheduled Date</label>
              <input type="date" value={form.scheduled_date} onChange={set('scheduled_date')} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Confidence Before (1–5): <strong style={{ color: 'var(--color-accent)' }}>{form.confidence_before}</strong></label>
            <input type="range" min={1} max={5} value={form.confidence_before} onChange={set('confidence_before')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea placeholder="What to focus on during this revision..." value={form.notes} onChange={set('notes')} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Est. Duration (minutes)</label>
            <input type="number" placeholder="45" value={form.duration_minutes} onChange={set('duration_minutes')} min={1} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => form.chapter.trim() && onSave({ ...form, revision_number: parseInt(form.revision_number), confidence_before: parseInt(form.confidence_before), duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null })}>
            {revision?.id ? 'Save' : 'Schedule Revision'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CompleteModal({ revision, onClose, onComplete }) {
  const [form, setForm] = useState({ confidence_after: 3, notes: '', duration_minutes: '' });
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>✅ Complete Revision</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-md)', padding: 'var(--spacing-md)', marginBottom: 'var(--spacing-sm)' }}>
            <div style={{ fontWeight: 700 }}>{revision.chapter}</div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{revision.subject} · Revision #{revision.revision_number}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Confidence After (1–5): <strong style={{ color: 'var(--color-accent)' }}>{form.confidence_after}</strong></label>
            <input type="range" min={1} max={5} value={form.confidence_after} onChange={e => setForm(f => ({ ...f, confidence_after: parseInt(e.target.value) }))} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
              <span>Very low</span><span>Average</span><span>Very high</span>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Time Taken (minutes)</label>
            <input type="number" placeholder="30" value={form.duration_minutes} onChange={e => setForm(f => ({ ...f, duration_minutes: e.target.value }))} min={1} />
          </div>
          <div className="form-group">
            <label className="form-label">Quick Notes</label>
            <textarea placeholder="How did it go?" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onComplete({ ...form, confidence_after: parseInt(form.confidence_after), duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null })}>
            Mark as Done ✓
          </button>
        </div>
      </div>
    </div>
  );
}

function RevisionCard({ revision, onComplete, onEdit, onDelete }) {
  const subjectColor = SUBJECT_COLORS[revision.subject] || 'var(--color-accent)';
  const overdue = revision.status === 'pending' && revision.scheduled_date < format(new Date(), 'yyyy-MM-dd');
  const dueToday = revision.status === 'pending' && isToday(new Date(revision.scheduled_date));
  const daysUntil = differenceInDays(new Date(revision.scheduled_date), new Date());

  return (
    <div className="card card-sm" style={{
      borderLeft: `3px solid ${revision.status === 'done' ? 'var(--color-success)' : overdue ? 'var(--color-danger)' : dueToday ? 'var(--color-warning)' : subjectColor}`,
      opacity: revision.status === 'done' ? 0.65 : 1
    }}>
      <div className="flex-between gap-sm">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>{revision.chapter}</span>
            {revision.topic && <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>· {revision.topic}</span>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge" style={{ background: `${subjectColor}20`, color: subjectColor }}>{revision.subject}</span>
            <span className="badge badge-info">Rev #{revision.revision_number}</span>
            {revision.status === 'done' ? (
              <span className="badge badge-success">✓ Done</span>
            ) : overdue ? (
              <span className="badge badge-danger">⚠ Overdue</span>
            ) : dueToday ? (
              <span className="badge badge-warning">Today</span>
            ) : (
              <span className="badge badge-accent">In {daysUntil}d</span>
            )}
            {revision.scheduled_date && (
              <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
                {format(new Date(revision.scheduled_date), 'dd MMM')}
              </span>
            )}
          </div>
          {revision.notes && (
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 4, fontStyle: 'italic' }} className="truncate">
              📌 {revision.notes}
            </div>
          )}
          {revision.status === 'done' && revision.confidence_after && (
            <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>
              {[1,2,3,4,5].map(n => (
                <div key={n} style={{ width: 6, height: 6, borderRadius: '50%', background: n <= revision.confidence_after ? 'var(--color-success)' : 'var(--color-surface-3)' }} />
              ))}
              <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginLeft: 4 }}>confidence after</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {revision.status === 'pending' && (
            <button className="btn btn-primary btn-sm" onClick={() => onComplete(revision)} style={{ whiteSpace: 'nowrap' }}>
              <CheckCircle size={12} /> Done
            </button>
          )}
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => onEdit(revision)} aria-label="Edit">✏</button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5, color: 'var(--color-danger)' }} onClick={() => onDelete(revision.id)} aria-label="Delete">🗑</button>
        </div>
      </div>
    </div>
  );
}

export default function RevisionPage() {
  const { user } = useAuth();
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [editRevision, setEditRevision] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [filterSubject, setFilterSubject] = useState('');

  const fetchRevisions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let q = db.revisions().select('*').eq('user_id', user.id).order('scheduled_date', { ascending: true });
    if (filterSubject) q = q.eq('subject', filterSubject);
    const { data, error } = await q;
    if (!error && data) setRevisions(data);
    setLoading(false);
  }, [user, filterSubject]);

  useEffect(() => { fetchRevisions(); }, [fetchRevisions]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        const { error } = await db.revisions().update(rest).eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        toast.success('Revision updated');
      } else {
        const { error } = await db.revisions().insert({ ...form, user_id: user.id });
        if (error) throw error;
        toast.success('Revision scheduled! 📅');
      }
      setShowModal(false);
      setEditRevision(null);
      fetchRevisions();
    } catch (e) { toast.error(e.message); }
  };

  const handleComplete = async ({ confidence_after, notes, duration_minutes }) => {
    if (!completeTarget) return;
    try {
      const rev = completeTarget;
      const nextInterval = SR_INTERVALS[Math.min(rev.revision_number + 1, 7)] || 90;
      const adjustedInterval = confidence_after <= 2 ? Math.max(1, Math.floor(nextInterval * 0.5)) : confidence_after >= 4 ? Math.ceil(nextInterval * 1.5) : nextInterval;
      const nextDate = format(addDays(new Date(), adjustedInterval), 'yyyy-MM-dd');

      const { error } = await db.revisions().update({
        status: 'done',
        completed_date: format(new Date(), 'yyyy-MM-dd'),
        confidence_after,
        notes: notes || rev.notes,
        duration_minutes,
        next_revision_date: nextDate,
        interval_days: adjustedInterval
      }).eq('id', rev.id).eq('user_id', user.id);
      if (error) throw error;

      // Auto-schedule next revision
      await db.revisions().insert({
        user_id: user.id,
        subject: rev.subject,
        chapter: rev.chapter,
        topic: rev.topic,
        revision_number: rev.revision_number + 1,
        scheduled_date: nextDate,
        status: 'pending',
        confidence_before: confidence_after,
        interval_days: adjustedInterval
      });

      toast.success(`✅ Revision done! Next in ${adjustedInterval} days`);
      setShowCompleteModal(false);
      setCompleteTarget(null);
      fetchRevisions();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this revision?')) return;
    await db.revisions().delete().eq('id', id).eq('user_id', user.id);
    setRevisions(rs => rs.filter(r => r.id !== id));
    toast.success('Deleted');
  };

  const filtered = revisions.filter(r => {
    if (activeTab === 'pending') return r.status === 'pending';
    if (activeTab === 'done') return r.status === 'done';
    if (activeTab === 'overdue') return r.status === 'pending' && r.scheduled_date < format(new Date(), 'yyyy-MM-dd');
    return true;
  });

  const overdueCount = revisions.filter(r => r.status === 'pending' && r.scheduled_date < format(new Date(), 'yyyy-MM-dd')).length;
  const todayCount = revisions.filter(r => r.status === 'pending' && isToday(new Date(r.scheduled_date))).length;
  const doneCount = revisions.filter(r => r.status === 'done').length;

  // Chart data
  const subjectRevData = SUBJECTS.map(s => ({
    subject: s,
    done: revisions.filter(r => r.subject === s && r.status === 'done').length,
    pending: revisions.filter(r => r.subject === s && r.status === 'pending').length,
    color: SUBJECT_COLORS[s]
  }));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Revision OS</h1>
          <p className="page-subtitle">Spaced repetition-powered revision planner</p>
        </div>
        <div className="page-actions">
          <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
            <option value="">All Subjects</option>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => { setEditRevision(null); setShowModal(true); }}>
            <Plus size={16} /> Schedule Revision
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card" style={{ borderColor: overdueCount > 0 ? 'rgba(248,113,113,0.3)' : undefined }}>
          <div className="stat-label" style={{ color: overdueCount > 0 ? 'var(--color-danger)' : undefined }}>Overdue</div>
          <div className="stat-value" style={{ color: overdueCount > 0 ? 'var(--color-danger)' : 'var(--color-text-primary)' }}>{overdueCount}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(251,191,36,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-warning)' }}>Due Today</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{todayCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Pending</div>
          <div className="stat-value">{revisions.filter(r => r.status === 'pending').length}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-success)' }}>Completed</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{doneCount}</div>
        </div>
      </div>

      {/* Subject chart */}
      {revisions.length > 0 && (
        <div className="card" style={{ marginBottom: 'var(--spacing-xl)' }}>
          <div className="section-title mb-md">Revision Progress by Subject</div>
          <div style={{ height: 140 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectRevData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={30}>
                <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.4)' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="done" name="Done" stackId="a" radius={[0,0,0,0]}>
                  {subjectRevData.map(d => <Cell key={d.subject} fill={`${d.color}CC`} />)}
                </Bar>
                <Bar dataKey="pending" name="Pending" stackId="a" radius={[3,3,0,0]}>
                  {subjectRevData.map(d => <Cell key={d.subject} fill={`${d.color}40`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 'var(--spacing-lg)' }}>
        {[
          { v: 'overdue', l: `Overdue${overdueCount > 0 ? ` (${overdueCount})` : ''}` },
          { v: 'pending', l: 'Upcoming' },
          { v: 'done', l: 'Completed' },
          { v: 'all', l: 'All' },
        ].map(({v,l}) => (
          <button key={v} className={`tab ${activeTab===v?'active':''}`} onClick={() => setActiveTab(v)}
            style={{ color: v === 'overdue' && overdueCount > 0 ? 'var(--color-danger)' : undefined }}>
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📅</div>
          <div className="empty-state-title">{activeTab === 'overdue' ? 'No overdue revisions!' : activeTab === 'done' ? 'No completed revisions yet' : 'No revisions scheduled'}</div>
          <div className="empty-state-desc">Schedule revisions to keep concepts fresh using spaced repetition</div>
          {activeTab !== 'done' && <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Schedule Revision</button>}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {filtered.map(r => (
            <RevisionCard key={r.id} revision={r}
              onComplete={r => { setCompleteTarget(r); setShowCompleteModal(true); }}
              onEdit={r => { setEditRevision(r); setShowModal(true); }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditRevision(null); setShowModal(true); }}>＋</button>

      {showModal && <RevisionModal revision={editRevision} onClose={() => { setShowModal(false); setEditRevision(null); }} onSave={handleSave} />}
      {showCompleteModal && completeTarget && <CompleteModal revision={completeTarget} onClose={() => { setShowCompleteModal(false); setCompleteTarget(null); }} onComplete={handleComplete} />}
    </div>
  );
}
