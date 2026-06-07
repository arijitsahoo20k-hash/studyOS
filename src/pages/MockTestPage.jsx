import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit, TrendingUp, TrendingDown } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };

function TestModal({ test, onClose, onSave }) {
  const [form, setForm] = useState({
    test_name: '', test_type: 'full', exam_type: 'JEE Main',
    test_date: format(new Date(), 'yyyy-MM-dd'),
    total_marks: 300, scored_marks: '', percentile: '', rank: '',
    total_questions: 90, attempted: '', correct: '', wrong: '', unattempted: '',
    time_taken_minutes: '', analysis_notes: '', areas_of_improvement: '', strengths: '',
    subject_breakdown: { Physics: { correct: '', wrong: '', unattempted: '' }, Chemistry: { correct: '', wrong: '', unattempted: '' }, Mathematics: { correct: '', wrong: '', unattempted: '' } },
    ...test
  });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const setNum = k => e => setForm(f => ({ ...f, [k]: e.target.value === '' ? '' : Number(e.target.value) }));

  const setSub = (subj, field) => e => {
    setForm(f => ({
      ...f,
      subject_breakdown: {
        ...f.subject_breakdown,
        [subj]: { ...f.subject_breakdown?.[subj], [field]: e.target.value === '' ? '' : Number(e.target.value) }
      }
    }));
  };

  const accuracy = form.attempted > 0 ? Math.round((form.correct / form.attempted) * 100) : 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{test?.id ? 'Edit Test' : '📊 Add Mock Test'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Test Name *</label>
              <input placeholder="e.g. Allen Major Test 5" value={form.test_name} onChange={set('test_name')} autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Test Date *</label>
              <input type="date" value={form.test_date} onChange={set('test_date')} />
            </div>
          </div>

          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Test Type</label>
              <select value={form.test_type} onChange={set('test_type')}>
                {['full','part','mini','chapter','subject'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Exam Pattern</label>
              <select value={form.exam_type} onChange={set('exam_type')}>
                {['JEE Main','JEE Advanced','BITSAT','WBJEE','Mock','Other'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Total Marks</label>
              <input type="number" value={form.total_marks} onChange={setNum('total_marks')} />
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Score Obtained</label>
              <input type="number" placeholder="e.g. 224" value={form.scored_marks} onChange={setNum('scored_marks')} />
            </div>
            <div className="form-group">
              <label className="form-label">Percentile</label>
              <input type="number" placeholder="e.g. 98.5" step="0.01" value={form.percentile} onChange={setNum('percentile')} />
            </div>
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Rank</label>
              <input type="number" placeholder="e.g. 1250" value={form.rank} onChange={setNum('rank')} />
            </div>
            <div className="form-group">
              <label className="form-label">Time Taken (min)</label>
              <input type="number" placeholder="180" value={form.time_taken_minutes} onChange={setNum('time_taken_minutes')} />
            </div>
          </div>

          <div className="input-row-3">
            <div className="form-group">
              <label className="form-label">Attempted</label>
              <input type="number" value={form.attempted} onChange={setNum('attempted')} />
            </div>
            <div className="form-group">
              <label className="form-label">Correct ✓</label>
              <input type="number" value={form.correct} onChange={setNum('correct')} />
            </div>
            <div className="form-group">
              <label className="form-label">Wrong ✗</label>
              <input type="number" value={form.wrong} onChange={setNum('wrong')} />
            </div>
          </div>

          {form.attempted > 0 && (
            <div style={{ background: 'var(--color-accent-dim)', border: '1px solid var(--color-accent)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-accent)' }}>
              Accuracy: {accuracy}% · {form.unattempted || (form.total_questions - form.attempted)} unattempted
            </div>
          )}

          {/* Subject breakdown */}
          <div>
            <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, marginBottom: 'var(--spacing-sm)', color: 'var(--color-text-secondary)' }}>Subject-wise Breakdown (optional)</div>
            {SUBJECTS.map(subj => (
              <div key={subj} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 1fr 1fr', gap: 'var(--spacing-sm)', alignItems: 'center', marginBottom: 'var(--spacing-sm)' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: SUBJECT_COLORS[subj] }}>{subj}</span>
                <input type="number" placeholder="Correct" value={form.subject_breakdown?.[subj]?.correct ?? ''} onChange={setSub(subj, 'correct')} />
                <input type="number" placeholder="Wrong" value={form.subject_breakdown?.[subj]?.wrong ?? ''} onChange={setSub(subj, 'wrong')} />
                <input type="number" placeholder="Unattempted" value={form.subject_breakdown?.[subj]?.unattempted ?? ''} onChange={setSub(subj, 'unattempted')} />
              </div>
            ))}
          </div>

          <div className="form-group">
            <label className="form-label">Analysis Notes</label>
            <textarea placeholder="Overall analysis of this test..." value={form.analysis_notes} onChange={set('analysis_notes')} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Strengths 💪</label>
              <textarea placeholder="What went well?" value={form.strengths} onChange={set('strengths')} rows={2} style={{ resize: 'vertical' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Areas to Improve 📈</label>
              <textarea placeholder="What needs work?" value={form.areas_of_improvement} onChange={set('areas_of_improvement')} rows={2} style={{ resize: 'vertical' }} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => form.test_name.trim() && onSave(form)}>
            {test?.id ? 'Save Changes' : 'Add Test'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TestCard({ test, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const pct = test.total_marks > 0 ? Math.round((test.scored_marks / test.total_marks) * 100) : 0;
  const accuracy = test.attempted > 0 ? Math.round((test.correct / test.attempted) * 100) : 0;

  return (
    <div className="card" style={{ borderLeft: `3px solid ${pct >= 60 ? 'var(--color-success)' : pct >= 40 ? 'var(--color-warning)' : 'var(--color-danger)'}` }}>
      <div className="flex-between gap-sm" onClick={() => setExpanded(e => !e)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setExpanded(x => !x)}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 'var(--font-size-md)', marginBottom: 4 }} className="truncate">{test.test_name}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>{format(new Date(test.test_date), 'dd MMM yyyy')}</span>
            <span className="badge badge-accent">{test.exam_type}</span>
            <span className="badge badge-info">{test.test_type}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 'var(--spacing-lg)', flexShrink: 0, alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900, color: pct >= 60 ? 'var(--color-success)' : pct >= 40 ? 'var(--color-warning)' : 'var(--color-danger)', lineHeight: 1 }}>
              {test.scored_marks ?? '—'}
            </div>
            <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>/{test.total_marks}</div>
          </div>
          {test.percentile && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900, color: 'var(--color-accent)', lineHeight: 1 }}>{test.percentile}</div>
              <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>%ile</div>
            </div>
          )}
          {test.rank && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 900, lineHeight: 1 }}>{test.rank.toLocaleString()}</div>
              <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>rank</div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onEdit(test); }}><Edit size={14} /></button>
            <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={e => { e.stopPropagation(); onDelete(test.id); }}><Trash2 size={14} /></button>
          </div>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 'var(--spacing-md)', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-md)' }}>
            {[
              { label: 'Attempted', value: test.attempted || '—', color: 'var(--color-info)' },
              { label: 'Correct', value: test.correct || '—', color: 'var(--color-success)' },
              { label: 'Wrong', value: test.wrong || '—', color: 'var(--color-danger)' },
              { label: 'Accuracy', value: accuracy ? `${accuracy}%` : '—', color: 'var(--color-warning)' },
              { label: 'Score %', value: `${pct}%`, color: 'var(--color-accent)' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm)' }}>
                <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 900, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Subject breakdown */}
          {test.subject_breakdown && Object.keys(test.subject_breakdown).length > 0 && (
            <div style={{ marginBottom: 'var(--spacing-md)' }}>
              <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-tertiary)', marginBottom: 8 }}>Subject Breakdown</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-sm)' }}>
                {SUBJECTS.map(subj => {
                  const sd = test.subject_breakdown?.[subj];
                  if (!sd) return null;
                  return (
                    <div key={subj} style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm)', borderLeft: `3px solid ${SUBJECT_COLORS[subj]}` }}>
                      <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: SUBJECT_COLORS[subj], marginBottom: 4 }}>{subj}</div>
                      <div style={{ fontSize: 10, display: 'flex', gap: 8 }}>
                        <span style={{ color: 'var(--color-success)' }}>✓{sd.correct || 0}</span>
                        <span style={{ color: 'var(--color-danger)' }}>✗{sd.wrong || 0}</span>
                        <span style={{ color: 'var(--color-text-tertiary)' }}>—{sd.unattempted || 0}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {test.analysis_notes && (
            <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginBottom: 8 }}>
              📝 {test.analysis_notes}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-sm)' }}>
            {test.strengths && <div style={{ background: 'rgba(52,211,153,0.06)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm)', fontSize: 'var(--font-size-xs)', border: '1px solid rgba(52,211,153,0.2)' }}><strong style={{ color: 'var(--color-success)' }}>Strengths:</strong> {test.strengths}</div>}
            {test.areas_of_improvement && <div style={{ background: 'rgba(251,191,36,0.06)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm)', fontSize: 'var(--font-size-xs)', border: '1px solid rgba(251,191,36,0.2)' }}><strong style={{ color: 'var(--color-warning)' }}>Improve:</strong> {test.areas_of_improvement}</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MockTestPage() {
  const { user } = useAuth();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTest, setEditTest] = useState(null);
  const [chartView, setChartView] = useState('score');

  const fetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await db.mockTests().select('*').eq('user_id', user.id).order('test_date', { ascending: true });
    if (data) setTests(data);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        await db.mockTests().update(rest).eq('id', id).eq('user_id', user.id);
        toast.success('Test updated');
      } else {
        await db.mockTests().insert({ ...form, user_id: user.id });
        toast.success('Test added! 📊');
      }
      setShowModal(false);
      setEditTest(null);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this test?')) return;
    await db.mockTests().delete().eq('id', id).eq('user_id', user.id);
    setTests(ts => ts.filter(t => t.id !== id));
    toast.success('Deleted');
  };

  const chartData = tests.map(t => ({
    name: t.test_name.length > 12 ? t.test_name.slice(0, 12) + '…' : t.test_name,
    score: t.scored_marks || 0,
    percentile: t.percentile || 0,
    rank: t.rank || 0,
    accuracy: t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0,
    date: format(new Date(t.test_date), 'dd MMM')
  }));

  const best = tests.reduce((b, t) => !b || (t.scored_marks || 0) > (b.scored_marks || 0) ? t : b, null);
  const latest = tests.length > 0 ? tests[tests.length - 1] : null;
  const trend = tests.length >= 2 ? (tests[tests.length-1].scored_marks || 0) - (tests[tests.length-2].scored_marks || 0) : null;
  const avgScore = tests.length > 0 ? Math.round(tests.reduce((s, t) => s + (t.scored_marks || 0), 0) / tests.length) : 0;
  const avgPercentile = tests.filter(t => t.percentile).length > 0 ? (tests.filter(t => t.percentile).reduce((s, t) => s + t.percentile, 0) / tests.filter(t => t.percentile).length).toFixed(1) : null;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mock Test Analyzer</h1>
          <p className="page-subtitle">{tests.length} tests recorded{avgPercentile ? ` · avg ${avgPercentile}%ile` : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditTest(null); setShowModal(true); }}>
          <Plus size={16} /> Add Test
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card">
          <div className="stat-label">Total Tests</div>
          <div className="stat-value">{tests.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Score</div>
          <div className="stat-value" style={{ color: 'var(--color-accent)' }}>{avgScore}</div>
        </div>
        {best && (
          <div className="stat-card" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
            <div className="stat-label" style={{ color: 'var(--color-success)' }}>Best Score</div>
            <div className="stat-value" style={{ color: 'var(--color-success)' }}>{best.scored_marks}</div>
            <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>{best.test_name}</div>
          </div>
        )}
        {trend !== null && (
          <div className="stat-card" style={{ borderColor: trend >= 0 ? 'rgba(52,211,153,0.3)' : 'rgba(248,113,113,0.3)' }}>
            <div className="stat-label">Recent Trend</div>
            <div className="stat-value" style={{ color: trend >= 0 ? 'var(--color-success)' : 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: 4 }}>
              {trend >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
              {trend >= 0 ? '+' : ''}{trend}
            </div>
          </div>
        )}
        {avgPercentile && (
          <div className="stat-card">
            <div className="stat-label">Avg Percentile</div>
            <div className="stat-value" style={{ color: 'var(--color-accent)' }}>{avgPercentile}%</div>
          </div>
        )}
      </div>

      {/* Trend chart */}
      {tests.length > 1 && (
        <div className="card" style={{ marginBottom: 'var(--spacing-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
            <div className="section-title">Performance Trend</div>
            <div className="tabs">
              {[{v:'score',l:'Score'},{v:'percentile',l:'Percentile'},{v:'accuracy',l:'Accuracy'}].map(({v,l}) => (
                <button key={v} className={`tab ${chartView===v?'active':''}`} onClick={() => setChartView(v)}>{l}</button>
              ))}
            </div>
          </div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} domain={chartView === 'percentile' ? [0, 100] : ['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 11 }} />
                <Line type="monotone" dataKey={chartView} stroke="#6C63FF" strokeWidth={2.5} dot={{ fill: '#6C63FF', r: 4, strokeWidth: 0 }} activeDot={{ r: 6, fill: '#6C63FF' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Test list */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : tests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <div className="empty-state-title">No tests recorded yet</div>
          <div className="empty-state-desc">Add your mock test results to track performance trends and identify weaknesses</div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add First Test</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[...tests].reverse().map(test => (
            <TestCard key={test.id} test={test}
              onEdit={t => { setEditTest(t); setShowModal(true); }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditTest(null); setShowModal(true); }}>＋</button>

      {showModal && (
        <TestModal test={editTest} onClose={() => { setShowModal(false); setEditTest(null); }} onSave={handleSave} />
      )}
    </div>
  );
}
