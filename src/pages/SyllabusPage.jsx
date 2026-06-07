import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, ChevronDown, ChevronRight, Edit, Trash2 } from 'lucide-react';


const JEE_SYLLABUS = {
  Physics: ['Mechanics', 'Kinematics', 'Laws of Motion', 'Work, Energy & Power', 'Rotational Motion', 'Gravitation', 'Properties of Matter', 'Thermodynamics', 'Waves & Sound', 'Electrostatics', 'Current Electricity', 'Magnetic Effects of Current', 'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves', 'Optics', 'Dual Nature of Matter', 'Atoms & Nuclei', 'Electronic Devices', 'Communication Systems'],
  Chemistry: ['Some Basic Concepts', 'Atomic Structure', 'Chemical Bonding', 'States of Matter', 'Thermodynamics', 'Equilibrium', 'Redox Reactions', 'Hydrogen', 'Block Elements (s)', 'Block Elements (p)', 'Organic Chemistry Basics', 'Hydrocarbons', 'Environmental Chemistry', 'Solid State', 'Solutions', 'Electrochemistry', 'Chemical Kinetics', 'Surface Chemistry', 'Block Elements (d, f)', 'Coordination Compounds', 'Organic Functional Groups', 'Polymers', 'Biomolecules'],
  Mathematics: ['Sets, Relations & Functions', 'Complex Numbers', 'Quadratic Equations', 'Sequences & Series', 'Permutations & Combinations', 'Binomial Theorem', 'Mathematical Induction', 'Coordinate Geometry', 'Straight Lines', 'Circles', 'Conic Sections', 'Limits & Continuity', 'Differentiation', 'Applications of Derivatives', 'Integration', 'Area Under Curves', 'Differential Equations', 'Vectors', '3D Geometry', 'Matrices & Determinants', 'Probability', 'Mathematical Logic', 'Statistics', 'Trigonometry']
};

const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };

function ChapterModal({ chapter, subject, onClose, onSave }) {
  const [form, setForm] = useState({
    subject: subject || 'Physics',
    chapter_name: '',
    theory_completion: 0,
    questions_completion: 0,
    mock_readiness: 0,
    confidence_level: 1,
    is_important: true,
    weightage: 5,
    notes: '',
    ...chapter
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));
  const setNum = k => e => setForm(f => ({ ...f, [k]: Number(e.target.value) }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{chapter?.id ? 'Edit Chapter' : 'Add Chapter'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select value={form.subject} onChange={set('subject')}>
                {Object.keys(JEE_SYLLABUS).map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Chapter Name *</label>
              <input list="chapter-list" placeholder="Chapter name" value={form.chapter_name} onChange={set('chapter_name')} autoFocus />
              <datalist id="chapter-list">{(JEE_SYLLABUS[form.subject] || []).map(c => <option key={c} value={c} />)}</datalist>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Theory Completion: <strong style={{ color: 'var(--color-accent)' }}>{form.theory_completion}%</strong></label>
            <input type="range" min={0} max={100} value={form.theory_completion} onChange={setNum('theory_completion')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Practice Questions: <strong style={{ color: 'var(--color-accent)' }}>{form.questions_completion}%</strong></label>
            <input type="range" min={0} max={100} value={form.questions_completion} onChange={setNum('questions_completion')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
          </div>
          <div className="form-group">
            <label className="form-label">Mock Test Readiness: <strong style={{ color: 'var(--color-accent)' }}>{form.mock_readiness}%</strong></label>
            <input type="range" min={0} max={100} value={form.mock_readiness} onChange={setNum('mock_readiness')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Confidence (1–5): <strong style={{ color: 'var(--color-accent)' }}>{form.confidence_level}</strong></label>
              <input type="range" min={1} max={5} value={form.confidence_level} onChange={setNum('confidence_level')} style={{ width: '100%', accentColor: 'var(--color-accent)' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Weightage (%)</label>
              <input type="number" min={1} max={20} value={form.weightage} onChange={setNum('weightage')} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea placeholder="Any notes about this chapter..." value={form.notes} onChange={set('notes')} rows={2} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => form.chapter_name.trim() && onSave(form)}>
            {chapter?.id ? 'Save' : 'Add Chapter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SubjectSection({ subject, chapters, onEdit, onDelete, onBulkAdd }) {
  const [expanded, setExpanded] = useState(true);
  const color = SUBJECT_COLORS[subject];

  const avg = (field) => chapters.length > 0 ? Math.round(chapters.reduce((s, c) => s + c[field], 0) / chapters.length) : 0;
  const theoryAvg = avg('theory_completion');
  const questionsAvg = avg('questions_completion');
  const readinessAvg = avg('mock_readiness');
  const overallAvg = Math.round((theoryAvg + questionsAvg + readinessAvg) / 3);

  const weak = chapters.filter(c => (c.theory_completion + c.questions_completion) / 2 < 40);
  const strong = chapters.filter(c => (c.theory_completion + c.questions_completion) / 2 >= 80);

  return (
    <div className="card" style={{ borderColor: `${color}30` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', cursor: 'pointer', marginBottom: expanded ? 'var(--spacing-lg)' : 0 }} onClick={() => setExpanded(e => !e)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setExpanded(x => !x)}>
        {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 800, color }}>{subject}</h2>
            <span className="badge" style={{ background: `${color}20`, color }}>{chapters.length} chapters</span>
            <span className="badge badge-success">{strong.length} strong</span>
            {weak.length > 0 && <span className="badge badge-danger">{weak.length} weak</span>}
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-lg)', marginTop: 6, flexWrap: 'wrap' }}>
            {[['Theory', theoryAvg], ['Practice', questionsAvg], ['Mock Ready', readinessAvg]].map(([lbl, val]) => (
              <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{lbl}</span>
                <div style={{ width: 60, height: 4, background: 'var(--color-surface-3)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${val}%`, height: '100%', background: color, borderRadius: 2 }} />
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color }}>{val}%</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 900, color, lineHeight: 1 }}>{overallAvg}%</div>
          <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>overall</div>
        </div>
      </div>

      {expanded && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--spacing-sm)' }}>
            <button className="btn btn-ghost btn-sm" onClick={onBulkAdd} style={{ fontSize: 10 }}>
              <Plus size={12} /> Add All JEE Chapters
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
            {chapters.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--spacing-lg)', color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>
                No chapters added yet
              </div>
            ) : chapters.map(chapter => {
              const overall = Math.round((chapter.theory_completion + chapter.questions_completion + chapter.mock_readiness) / 3);
              const isWeak = overall < 40;
              const isStrong = overall >= 80;
              return (
                <div key={chapter.id} className="card card-xs" style={{
                  borderColor: isWeak ? 'rgba(248,113,113,0.2)' : isStrong ? 'rgba(52,211,153,0.2)' : undefined,
                  background: isWeak ? 'rgba(248,113,113,0.04)' : isStrong ? 'rgba(52,211,153,0.04)' : undefined
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>{chapter.chapter_name}</span>
                        {isWeak && <span className="badge badge-danger" style={{ fontSize: 9 }}>Weak</span>}
                        {isStrong && <span className="badge badge-success" style={{ fontSize: 9 }}>Strong</span>}
                        <div style={{ display: 'flex', gap: 2 }}>
                          {[1,2,3,4,5].map(n => (
                            <div key={n} style={{ width: 5, height: 5, borderRadius: '50%', background: n <= chapter.confidence_level ? color : 'var(--color-surface-3)' }} />
                          ))}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 'var(--spacing-md)', flexWrap: 'wrap' }}>
                        {[['Theory', chapter.theory_completion], ['Practice', chapter.questions_completion], ['Mock', chapter.mock_readiness]].map(([lbl, val]) => (
                          <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{lbl}</span>
                            <div style={{ width: 40, height: 3, background: 'var(--color-surface-3)', borderRadius: 2 }}>
                              <div style={{ width: `${val}%`, height: '100%', background: color, borderRadius: 2 }} />
                            </div>
                            <span style={{ fontSize: 10, fontWeight: 700, color }}>{val}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => onEdit(chapter)} aria-label="Edit"><Edit size={12} /></button>
                      <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => onDelete(chapter.id)} aria-label="Delete"><Trash2 size={12} /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SyllabusPage() {
  const { user } = useAuth();
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editChapter, setEditChapter] = useState(null);
  const [defaultSubject, setDefaultSubject] = useState('Physics');

  const fetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await db.syllabus().select('*').eq('user_id', user.id).order('chapter_name');
    if (!error && data) setChapters(data);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        const { error: updateErr } = await db.syllabus().update(rest).eq('id', id).eq('user_id', user.id);
        if (updateErr) throw updateErr;
        toast.success('Chapter updated');
      } else {
        const { error: insertErr } = await db.syllabus().insert({ ...form, user_id: user.id });
        if (insertErr) throw insertErr;
        toast.success('Chapter added');
      }
      setShowModal(false);
      setEditChapter(null);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this chapter?')) return;
    await db.syllabus().delete().eq('id', id).eq('user_id', user.id);
    setChapters(cs => cs.filter(c => c.id !== id));
    toast.success('Removed');
  };

  const handleBulkAdd = async (subject) => {
    const existing = chapters.filter(c => c.subject === subject).map(c => c.chapter_name);
    const toAdd = JEE_SYLLABUS[subject].filter(c => !existing.includes(c));
    if (toAdd.length === 0) { toast('All chapters already added!'); return; }
    try {
      const rows = toAdd.map((chapter_name, i) => ({
        user_id: user.id, subject, chapter_name, chapter_number: existing.length + i + 1,
        theory_completion: 0, questions_completion: 0, mock_readiness: 0, confidence_level: 1
      }));
      const { error } = await db.syllabus().insert(rows);
      if (error) throw error;
      toast.success(`Added ${toAdd.length} chapters for ${subject}`);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const totalChapters = chapters.length;
  const strongChapters = chapters.filter(c => (c.theory_completion + c.questions_completion) / 2 >= 80).length;
  const weakChapters = chapters.filter(c => (c.theory_completion + c.questions_completion) / 2 < 40 && (c.theory_completion + c.questions_completion) > 0).length;
  const overallPct = totalChapters > 0 ? Math.round(chapters.reduce((s, c) => s + (c.theory_completion + c.questions_completion + c.mock_readiness) / 3, 0) / totalChapters) : 0;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Syllabus Tracker</h1>
          <p className="page-subtitle">{totalChapters} chapters · {overallPct}% overall completion</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => { setEditChapter(null); setShowModal(true); }}>
            <Plus size={16} /> Add Chapter
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value" style={{ color: 'var(--color-accent)' }}>{overallPct}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Chapters</div>
          <div className="stat-value">{totalChapters}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-success)' }}>Strong Chapters</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{strongChapters}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(248,113,113,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-danger)' }}>Weak Chapters</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{weakChapters}</div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
          {Object.keys(JEE_SYLLABUS).map(subject => (
            <SubjectSection
              key={subject}
              subject={subject}
              chapters={chapters.filter(c => c.subject === subject)}
              onEdit={c => { setEditChapter(c); setShowModal(true); }}
              onDelete={handleDelete}
              onBulkAdd={() => handleBulkAdd(subject)}
            />
          ))}
        </div>
      )}

      {showModal && (
        <ChapterModal
          chapter={editChapter}
          subject={defaultSubject}
          onClose={() => { setShowModal(false); setEditChapter(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
