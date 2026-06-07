import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, subDays, eachDayOfInterval, isToday } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import CalendarHeatmap from 'react-calendar-heatmap';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics', 'General'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6', General: '#A78BFA' };
const MOODS = [
  { value: 'great',   label: '🤩 Great',   color: 'var(--color-success)'   },
  { value: 'good',    label: '😊 Good',    color: 'var(--color-info)'      },
  { value: 'neutral', label: '😐 Neutral', color: 'var(--color-text-secondary)' },
  { value: 'tired',   label: '😴 Tired',   color: 'var(--color-warning)'   },
  { value: 'bad',     label: '😣 Bad',     color: 'var(--color-danger)'    },
];

function LogModal({ log, onClose, onSave }) {
  const [form, setForm] = useState({
    subject: 'Physics', chapter: '', topic: '',
    study_date: format(new Date(), 'yyyy-MM-dd'),
    start_time: '', end_time: '',
    mood: 'good', productivity_score: 3, remarks: '', tags: '',
    ...log,
    // Strip the generated duration_minutes if editing so we don't re-send it
    duration_minutes: undefined,
    tags: Array.isArray(log?.tags) ? log.tags.join(', ') : (log?.tags || ''),
  });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const computedDuration = () => {
    if (!form.start_time || !form.end_time) return null;
    const [sh, sm] = form.start_time.split(':').map(Number);
    const [eh, em] = form.end_time.split(':').map(Number);
    const mins = (eh * 60 + em) - (sh * 60 + sm);
    return mins > 0 ? mins : null;
  };

  const duration = computedDuration();

  const handleSave = () => {
    if (!form.start_time || !form.end_time) { toast.error('Start and end time are required'); return; }
    if (!computedDuration()) { toast.error('End time must be after start time'); return; }
    // Never send duration_minutes — it's a GENERATED ALWAYS STORED column
    const { duration_minutes: _drop, ...rest } = form;
    onSave({
      ...rest,
      productivity_score: parseInt(form.productivity_score, 10),
      tags: typeof form.tags === 'string'
        ? form.tags.split(',').map(t => t.trim()).filter(Boolean)
        : (form.tags || []),
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800, fontSize: 'var(--font-size-lg)' }}>
            {log?.id ? 'Edit Session' : '📚 Log Study Session'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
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
              <label className="form-label">Chapter</label>
              <input placeholder="e.g. Kinematics" value={form.chapter} onChange={set('chapter')} autoFocus />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Topic</label>
            <input placeholder="e.g. Projectile motion" value={form.topic} onChange={set('topic')} />
          </div>
          <div className="form-group">
            <label className="form-label">Date *</label>
            <input type="date" value={form.study_date} onChange={set('study_date')} max={format(new Date(), 'yyyy-MM-dd')} />
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input type="time" value={form.start_time} onChange={set('start_time')} />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input type="time" value={form.end_time} onChange={set('end_time')} />
            </div>
          </div>
          {duration && (
            <div style={{ background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} style={{ color: 'var(--color-accent)' }} />
              <span style={{ fontWeight: 700, color: 'var(--color-accent)', fontSize: 'var(--font-size-sm)' }}>
                Duration: {Math.floor(duration / 60)}h {duration % 60}m
              </span>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Mood</label>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
              {MOODS.map(m => (
                <button
                  key={m.value} type="button"
                  onClick={() => setForm(f => ({ ...f, mood: m.value }))}
                  style={{ padding: '6px 12px', borderRadius: 'var(--radius-full)', border: '1.5px solid', cursor: 'pointer', fontSize: 'var(--font-size-xs)', fontWeight: 700, transition: 'all 150ms',
                    borderColor: form.mood === m.value ? m.color : 'var(--color-border)',
                    background:  form.mood === m.value ? `${m.color}20` : 'transparent',
                    color:       form.mood === m.value ? m.color : 'var(--color-text-secondary)',
                  }}
                >{m.label}</button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">
              Productivity Score (1–5):&nbsp;
              <strong style={{ color: 'var(--color-accent)' }}>{form.productivity_score}</strong>
            </label>
            <input type="range" min={1} max={5} step={1} value={form.productivity_score} onChange={set('productivity_score')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
              <span>Unproductive</span><span>Average</span><span>Highly productive</span>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Remarks</label>
            <textarea placeholder="How did the session go?" value={form.remarks} onChange={set('remarks')} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Tags</label>
            <input placeholder="mock, revision, new-topic" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={set('tags')} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {log?.id ? 'Save Changes' : '📚 Log Session'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudyLogPage() {
  const { user }  = useAuth();
  const [logs, setLogs]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editLog, setEditLog]     = useState(null);
  const [view, setView]           = useState('list');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterDate, setFilterDate]       = useState('week');

  /* Compute date range outside useCallback so it isn't a dep itself */
  const getDateRange = useCallback(() => {
    const end = new Date();
    if (filterDate === 'today') return { start: format(end, 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd') };
    if (filterDate === 'week')  return { start: format(subDays(end, 6),  'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd') };
    if (filterDate === 'month') return { start: format(subDays(end, 29), 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd') };
    return { start: format(subDays(end, 364), 'yyyy-MM-dd'), end: format(end, 'yyyy-MM-dd') };
  }, [filterDate]);

  const fetchLogs = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { start, end } = getDateRange();
    let q = db.studyLogs()
      .select('*')
      .eq('user_id', user.id)
      .gte('study_date', start)
      .lte('study_date', end)
      .order('study_date', { ascending: false })
      .order('start_time', { ascending: false });
    if (filterSubject) q = q.eq('subject', filterSubject);
    const { data, error } = await q;
    if (!error && data) setLogs(data);
    setLoading(false);
  }, [user, filterSubject, getDateRange]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        // Exclude duration_minutes (GENERATED ALWAYS column) from update payload
        const { id, duration_minutes: _drop, ...rest } = form;
        const { error } = await db.studyLogs().update(rest).eq('id', id).eq('user_id', user.id);
        if (error) throw error;
        toast.success('Session updated');
      } else {
        const { error } = await db.studyLogs().insert({ ...form, user_id: user.id });
        if (error) throw error;
        toast.success('Study session logged! 📚');
      }
      setShowModal(false);
      setEditLog(null);
      fetchLogs();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this session?')) return;
    const { error } = await db.studyLogs().delete().eq('id', id).eq('user_id', user.id);
    if (!error) { setLogs(l => l.filter(x => x.id !== id)); toast.success('Deleted'); }
  };

  // Stats
  const totalMins  = logs.reduce((s, l) => s + (l.duration_minutes || 0), 0);
  const avgMins    = logs.length > 0 ? Math.round(totalMins / logs.length) : 0;
  const bySubject  = SUBJECTS.reduce((acc, s) => {
    const mins = logs.filter(l => l.subject === s).reduce((sum, l) => sum + (l.duration_minutes || 0), 0);
    if (mins > 0) acc[s] = mins;
    return acc;
  }, {});

  // Chart data (only in chart view to avoid computing every render)
  const { start, end } = getDateRange();
  const dateRange  = eachDayOfInterval({ start: new Date(start), end: new Date(end) });
  const chartData  = dateRange.map(d => {
    const ds      = format(d, 'yyyy-MM-dd');
    const dayLogs = logs.filter(l => l.study_date === ds);
    return {
      date:      format(d, 'dd MMM'),
      shortDate: format(d, 'EEE'),
      minutes:   dayLogs.reduce((s, l) => s + (l.duration_minutes || 0), 0),
      ...SUBJECTS.reduce((acc, s) => ({
        ...acc,
        [s]: dayLogs.filter(l => l.subject === s).reduce((sum, l) => sum + (l.duration_minutes || 0), 0),
      }), {}),
    };
  });

  const heatmapData = logs.reduce((acc, l) => {
    const existing = acc.find(d => d.date === l.study_date);
    if (existing) existing.count += (l.duration_minutes || 0);
    else acc.push({ date: l.study_date, count: l.duration_minutes || 0 });
    return acc;
  }, []);

  const moodEmoji  = { great: '🤩', good: '😊', neutral: '😐', tired: '😴', bad: '😣' };
  const prodColor  = s => s >= 4 ? 'var(--color-success)' : s >= 3 ? 'var(--color-warning)' : 'var(--color-danger)';

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Study Log</h1>
          <p className="page-subtitle">
            {(totalMins / 60).toFixed(1)}h logged · {logs.length} sessions
          </p>
        </div>
        <div className="page-actions">
          <div className="tabs">
            {[{ v: 'list', l: 'Sessions' }, { v: 'chart', l: 'Charts' }].map(({ v, l }) => (
              <button key={v} className={`tab ${view === v ? 'active' : ''}`} onClick={() => setView(v)}>{l}</button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => { setEditLog(null); setShowModal(true); }}>
            <Plus size={16} /> Log Session
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card">
          <div className="stat-label">Total Hours</div>
          <div className="stat-value" style={{ color: 'var(--color-accent)' }}>{(totalMins / 60).toFixed(1)}h</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Sessions</div>
          <div className="stat-value">{logs.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg / Session</div>
          <div className="stat-value">{Math.floor(avgMins / 60)}h {avgMins % 60}m</div>
        </div>
        {Object.entries(bySubject).map(([subj, mins]) => (
          <div key={subj} className="stat-card" style={{ borderColor: `${SUBJECT_COLORS[subj] || '#6C63FF'}40` }}>
            <div className="stat-label" style={{ color: SUBJECT_COLORS[subj] }}>{subj}</div>
            <div className="stat-value" style={{ color: SUBJECT_COLORS[subj] }}>{(mins / 60).toFixed(1)}h</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="tabs">
          {[{ v: 'today', l: 'Today' }, { v: 'week', l: 'Week' }, { v: 'month', l: 'Month' }, { v: 'year', l: 'Year' }].map(({ v, l }) => (
            <button key={v} className={`tab ${filterDate === v ? 'active' : ''}`} onClick={() => setFilterDate(v)}>{l}</button>
          ))}
        </div>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
          <option value="">All Subjects</option>
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {view === 'chart' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xl)' }}>
          <div className="card">
            <div className="section-title mb-md">Study Hours by Day</div>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barSize={filterDate === 'year' ? 4 : 20}>
                  <XAxis dataKey={filterDate === 'week' ? 'shortDate' : 'date'} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} interval={filterDate === 'month' ? 6 : 0} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={v => `${(v / 60).toFixed(0)}h`} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                  <Tooltip formatter={v => [`${(v / 60).toFixed(1)}h`]} contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                  {filterSubject ? (
                    <Bar dataKey={filterSubject} fill={SUBJECT_COLORS[filterSubject] || '#6C63FF'} radius={[3, 3, 0, 0]} />
                  ) : SUBJECTS.map(s => (
                    <Bar key={s} dataKey={s} stackId="a" fill={SUBJECT_COLORS[s]} radius={s === 'Mathematics' ? [3, 3, 0, 0] : undefined} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {filterDate === 'year' && (
            <div className="card">
              <div className="section-title mb-md">Study Heatmap</div>
              <div style={{ overflowX: 'auto' }}>
                <CalendarHeatmap
                  startDate={subDays(new Date(), 364)}
                  endDate={new Date()}
                  values={heatmapData}
                  classForValue={v => {
                    if (!v || v.count === 0) return 'color-empty';
                    if (v.count < 60)  return 'color-scale-1';
                    if (v.count < 180) return 'color-scale-2';
                    if (v.count < 360) return 'color-scale-3';
                    return 'color-scale-4';
                  }}
                  tooltipDataAttrs={v => ({ 'data-tooltip': v?.date ? `${v.date}: ${v?.count ? `${Math.round(v.count / 60 * 10) / 10}h` : '0'}` : '' })}
                  showWeekdayLabels
                />
              </div>
              <style>{`
                .react-calendar-heatmap .color-empty   { fill: var(--color-surface-3); }
                .react-calendar-heatmap .color-scale-1 { fill: rgba(108,99,255,0.25); }
                .react-calendar-heatmap .color-scale-2 { fill: rgba(108,99,255,0.5);  }
                .react-calendar-heatmap .color-scale-3 { fill: rgba(108,99,255,0.75); }
                .react-calendar-heatmap .color-scale-4 { fill: #6C63FF; }
              `}</style>
            </div>
          )}
        </div>
      ) : loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : logs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">No sessions logged</div>
          <div className="empty-state-desc">Log your study sessions to track progress and build streaks</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Log First Session</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {logs.map(log => (
            <div key={log.id} className="card card-sm" style={{ borderLeft: `3px solid ${SUBJECT_COLORS[log.subject] || 'var(--color-accent)'}` }}>
              <div className="flex-between">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', flex: 1, minWidth: 0 }}>
                  <div style={{ flexShrink: 0 }}>
                    <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 900, color: SUBJECT_COLORS[log.subject] || 'var(--color-accent)', lineHeight: 1 }}>
                      {Math.floor((log.duration_minutes || 0) / 60)}h{(log.duration_minutes || 0) % 60 > 0 ? `${(log.duration_minutes || 0) % 60}m` : ''}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
                      {log.start_time?.slice(0, 5)} – {log.end_time?.slice(0, 5)}
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ color: SUBJECT_COLORS[log.subject] || 'var(--color-accent)' }}>{log.subject}</span>
                      {log.chapter && <><span style={{ color: 'var(--color-text-tertiary)' }}>›</span><span>{log.chapter}</span></>}
                      {log.topic   && <><span style={{ color: 'var(--color-text-tertiary)' }}>›</span><span style={{ color: 'var(--color-text-secondary)' }}>{log.topic}</span></>}
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 3, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
                        {isToday(new Date(log.study_date)) ? 'Today' : format(new Date(log.study_date + 'T00:00:00'), 'dd MMM')}
                      </span>
                      <span style={{ fontSize: 12 }}>{moodEmoji[log.mood] || '😐'}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: prodColor(log.productivity_score) }}>
                        {'★'.repeat(log.productivity_score || 0)}{'☆'.repeat(5 - (log.productivity_score || 0))}
                      </span>
                      {log.remarks && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontStyle: 'italic' }} className="truncate">{log.remarks}</span>}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => { setEditLog(log); setShowModal(true); }} aria-label="Edit"><Edit size={14} /></button>
                  <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => handleDelete(log.id)} aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditLog(null); setShowModal(true); }} aria-label="Log session">＋</button>

      {showModal && (
        <LogModal
          log={editLog}
          onClose={() => { setShowModal(false); setEditLog(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
