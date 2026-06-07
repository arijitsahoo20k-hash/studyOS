// ===================== ExamsPage.jsx =====================
import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit, Calendar, Target, TrendingUp } from 'lucide-react';

const IMPORTANCE_COLORS = { critical: 'var(--color-danger)', high: 'var(--color-warning)', medium: 'var(--color-info)', low: 'var(--color-text-tertiary)' };
const IMPORTANCE_BADGES = { critical: 'badge-danger', high: 'badge-warning', medium: 'badge-info', low: '' };

function ExamModal({ exam, onClose, onSave }) {
  const [form, setForm] = useState({
    name: '', full_name: '', exam_date: '', registration_deadline: '',
    target_rank: '', target_percentile: '', target_score: '', max_score: 300,
    importance: 'high', status: 'upcoming', notes: '', color: '#6C63FF',
    ...exam
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const daysLeft = form.exam_date ? Math.max(0, differenceInDays(new Date(form.exam_date), new Date())) : null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{exam?.id ? 'Edit Exam' : '📅 Add Exam'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Short Name *</label>
              <input placeholder="e.g. JEE Main" value={form.name} onChange={set('name')} autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input placeholder="Joint Entrance Examination Main" value={form.full_name} onChange={set('full_name')} />
            </div>
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Exam Date *</label>
              <input type="date" value={form.exam_date?.slice?.(0, 10) || ''} onChange={set('exam_date')} />
            </div>
            <div className="form-group">
              <label className="form-label">Registration Deadline</label>
              <input type="date" value={form.registration_deadline?.slice?.(0, 10) || ''} onChange={set('registration_deadline')} />
            </div>
          </div>
          {daysLeft !== null && (
            <div style={{ background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', fontWeight: 700, color: 'var(--color-accent)', fontSize: 'var(--font-size-sm)' }}>
              ⏳ {daysLeft} days remaining
            </div>
          )}
          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Target Rank</label>
              <input type="number" placeholder="e.g. 1000" value={form.target_rank} onChange={set('target_rank')} />
            </div>
            <div className="form-group">
              <label className="form-label">Target %ile</label>
              <input type="number" placeholder="99" step="0.01" value={form.target_percentile} onChange={set('target_percentile')} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Score</label>
              <input type="number" placeholder="280" value={form.target_score} onChange={set('target_score')} />
            </div>
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Importance</label>
              <select value={form.importance} onChange={set('importance')}>
                {['critical','high','medium','low'].map(i => <option key={i} value={i}>{i.charAt(0).toUpperCase()+i.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select value={form.status} onChange={set('status')}>
                {['upcoming','appeared','cleared','missed'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Accent Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['#6C63FF','#38BDF8','#34D399','#F472B6','#FBBF24','#F87171'].map(c => (
                <div key={c} onClick={() => setForm(f => ({ ...f, color: c }))} style={{ width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer', border: form.color === c ? '3px solid white' : '2px solid transparent', boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none', transition: 'all 150ms' }} />
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea placeholder="Any notes about this exam..." value={form.notes} onChange={set('notes')} rows={2} style={{ resize: 'vertical' }} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => form.name.trim() && onSave(form)}>
            {exam?.id ? 'Save' : 'Add Exam'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ExamsPage() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editExam, setEditExam] = useState(null);

  const fetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await db.exams().select('*').eq('user_id', user.id).order('exam_date');
    if (data) setExams(data);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        await db.exams().update(rest).eq('id', id).eq('user_id', user.id);
        toast.success('Exam updated');
      } else {
        await db.exams().insert({ ...form, user_id: user.id });
        toast.success('Exam added! 📅');
      }
      setShowModal(false);
      setEditExam(null);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this exam?')) return;
    await db.exams().delete().eq('id', id).eq('user_id', user.id);
    setExams(es => es.filter(e => e.id !== id));
    toast.success('Deleted');
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Exam Tracker</h1>
          <p className="page-subtitle">{exams.filter(e => e.status === 'upcoming').length} upcoming exams</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditExam(null); setShowModal(true); }}>
          <Plus size={16} /> Add Exam
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--spacing-md)' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 160, borderRadius: 'var(--radius-xl)' }} />)}
        </div>
      ) : exams.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📅</div>
          <div className="empty-state-title">No exams added</div>
          <div className="empty-state-desc">Add your target exams to track countdown and preparation</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add Exam</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--spacing-md)' }}>
          {exams.map(exam => {
            const daysLeft = exam.exam_date ? Math.max(0, differenceInDays(new Date(exam.exam_date), new Date())) : null;
            const isUpcoming = exam.status === 'upcoming';
            return (
              <div key={exam.id} className="card" style={{ borderTop: `4px solid ${exam.color || '#6C63FF'}`, position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, borderRadius: '0 0 0 80px', background: `${exam.color || '#6C63FF'}15`, pointerEvents: 'none' }} />
                <div className="flex-between mb-sm">
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 'var(--font-size-xl)' }}>{exam.name}</div>
                    {exam.full_name && <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{exam.full_name}</div>}
                  </div>
                  <span className={`badge ${IMPORTANCE_BADGES[exam.importance]}`}>{exam.importance}</span>
                </div>

                {daysLeft !== null && isUpcoming && (
                  <div style={{ margin: 'var(--spacing-sm) 0' }}>
                    <div style={{ fontSize: 48, fontWeight: 900, color: exam.color || 'var(--color-accent)', lineHeight: 1 }}>{daysLeft}</div>
                    <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>days left</div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>{exam.exam_date ? format(new Date(exam.exam_date), 'dd MMMM yyyy') : ''}</div>
                  </div>
                )}

                {!isUpcoming && (
                  <div style={{ margin: 'var(--spacing-sm) 0' }}>
                    <span className={`badge ${exam.status === 'cleared' ? 'badge-success' : exam.status === 'missed' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: 'var(--font-size-sm)', padding: '4px 12px' }}>
                      {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                    </span>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 4 }}>
                      {exam.exam_date ? format(new Date(exam.exam_date), 'dd MMMM yyyy') : ''}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap', marginBottom: 'var(--spacing-sm)' }}>
                  {exam.target_rank && <div style={{ textAlign: 'center', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: '4px 10px' }}><div style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)', color: exam.color }}>{exam.target_rank.toLocaleString()}</div><div style={{ fontSize: 9, color: 'var(--color-text-tertiary)' }}>Target Rank</div></div>}
                  {exam.target_percentile && <div style={{ textAlign: 'center', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: '4px 10px' }}><div style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)', color: exam.color }}>{exam.target_percentile}%</div><div style={{ fontSize: 9, color: 'var(--color-text-tertiary)' }}>Percentile</div></div>}
                  {exam.target_score && <div style={{ textAlign: 'center', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: '4px 10px' }}><div style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)', color: exam.color }}>{exam.target_score}</div><div style={{ fontSize: 9, color: 'var(--color-text-tertiary)' }}>Score</div></div>}
                </div>

                <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => { setEditExam(exam); setShowModal(true); }}><Edit size={14} /></button>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => handleDelete(exam.id)}><Trash2 size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button className="fab" onClick={() => { setEditExam(null); setShowModal(true); }}>＋</button>

      {showModal && (
        <ExamModal exam={editExam} onClose={() => { setShowModal(false); setEditExam(null); }} onSave={handleSave} />
      )}
    </div>
  );
}

export default ExamsPage;
