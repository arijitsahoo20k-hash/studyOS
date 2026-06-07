import { useState, useEffect, useCallback, useRef } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { Plus, Search, Star, Trash2, Edit, ChevronRight, Sigma } from 'lucide-react';

const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'];
const SUBJECT_COLORS = { Physics: '#38BDF8', Chemistry: '#34D399', Mathematics: '#F472B6' };
const REVISION_STATUSES = ['not_revised', 'revising', 'memorized'];

// Inline KaTeX renderer
function Formula({ latex }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !latex) return;
    try {
      // Dynamically load katex if available
      if (window.katex) {
        window.katex.render(latex, ref.current, { throwOnError: false, displayMode: true });
      } else {
        ref.current.textContent = latex;
      }
    } catch {
      if (ref.current) ref.current.textContent = latex;
    }
  }, [latex]);
  return (
    <div
      ref={ref}
      style={{
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--font-size-md)',
        color: 'var(--color-text-primary)',
        padding: 'var(--spacing-sm) var(--spacing-md)',
        background: 'var(--color-surface-2)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--color-border)',
        overflowX: 'auto',
        textAlign: 'center',
        letterSpacing: '0.02em',
      }}
    />
  );
}

function FormulaModal({ formula, onClose, onSave }) {
  const [form, setForm] = useState({
    subject: 'Physics', chapter: '', topic: '', title: '',
    formula_latex: '', formula_description: '', derivation: '',
    conditions: '', units: '', example: '',
    revision_status: 'not_revised', tags: '',
    is_favorite: false,
    ...formula,
    tags: Array.isArray(formula?.tags) ? formula.tags.join(', ') : (formula?.tags || '')
  });
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{formula?.id ? 'Edit Formula' : '∑ Add Formula'}</h3>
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
              <input placeholder="Specific topic" value={form.topic} onChange={set('topic')} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Formula Title *</label>
            <input placeholder="e.g. Second Equation of Motion" value={form.title} onChange={set('title')} />
          </div>

          <div className="form-group">
            <label className="form-label">Formula (LaTeX / plain text) *</label>
            <input
              placeholder="e.g. v = u + at  or  v^2 = u^2 + 2as"
              value={form.formula_latex}
              onChange={set('formula_latex')}
              style={{ fontFamily: 'var(--font-mono)' }}
            />
            {form.formula_latex && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600, marginBottom: 4 }}>Preview:</div>
                <Formula latex={form.formula_latex} />
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Description / Explanation</label>
            <textarea placeholder="What does this formula represent?" value={form.formula_description} onChange={set('formula_description')} rows={2} style={{ resize: 'vertical' }} />
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Conditions / Validity</label>
              <input placeholder="e.g. Only for uniform acceleration" value={form.conditions} onChange={set('conditions')} />
            </div>
            <div className="form-group">
              <label className="form-label">Units / Dimensions</label>
              <input placeholder="e.g. m/s, [M0L1T-1]" value={form.units} onChange={set('units')} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Example</label>
            <textarea placeholder="Quick example of usage..." value={form.example} onChange={set('example')} rows={2} style={{ resize: 'vertical' }} />
          </div>

          <div className="form-group">
            <label className="form-label">Derivation (optional)</label>
            <textarea placeholder="Short derivation or key steps..." value={form.derivation} onChange={set('derivation')} rows={3} style={{ resize: 'vertical' }} />
          </div>

          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Revision Status</label>
              <select value={form.revision_status} onChange={set('revision_status')}>
                {REVISION_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tags</label>
              <input placeholder="important, exam, derivation" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={set('tags')} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => (form.title.trim() && form.formula_latex.trim()) && onSave({
            ...form,
            tags: typeof form.tags === 'string' ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : form.tags
          })}>
            {formula?.id ? 'Save Changes' : 'Add Formula'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FormulaCard({ formula, onEdit, onDelete, onToggleFav, onRevise }) {
  const [expanded, setExpanded] = useState(false);
  const color = SUBJECT_COLORS[formula.subject] || 'var(--color-accent)';
  const revColor = { not_revised: 'var(--color-danger)', revising: 'var(--color-warning)', memorized: 'var(--color-success)' };
  const revBadge = { not_revised: 'badge-danger', revising: 'badge-warning', memorized: 'badge-success' };

  return (
    <div className="card" style={{ borderLeft: `3px solid ${color}` }}>
      <div
        onClick={() => setExpanded(e => !e)}
        style={{ cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-sm)' }}
        role="button"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && setExpanded(x => !x)}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
            <span style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)' }}>{formula.title}</span>
            {formula.is_favorite && <Star size={12} style={{ color: 'var(--color-warning)', fill: 'var(--color-warning)', flexShrink: 0 }} />}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge" style={{ background: `${color}20`, color }}>{formula.subject}</span>
            <span style={{ fontSize: 10, color: 'var(--color-text-secondary)' }}>{formula.chapter}</span>
            {formula.topic && <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>· {formula.topic}</span>}
            <span className={`badge ${revBadge[formula.revision_status]}`}>{formula.revision_status?.replace(/_/g, ' ')}</span>
          </div>
          <div style={{ marginTop: 8, fontFamily: 'var(--font-mono)', fontSize: 'var(--font-size-sm)', color: color, padding: '4px 8px', background: `${color}12`, borderRadius: 'var(--radius-xs)', display: 'inline-block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {formula.formula_latex}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onToggleFav(formula); }} title={formula.is_favorite ? 'Unfavorite' : 'Favorite'}>
            <Star size={13} style={{ color: formula.is_favorite ? 'var(--color-warning)' : undefined, fill: formula.is_favorite ? 'var(--color-warning)' : 'none' }} />
          </button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onEdit(formula); }}><Edit size={13} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={e => { e.stopPropagation(); onDelete(formula.id); }}><Trash2 size={13} /></button>
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 'var(--spacing-md)', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--color-border)' }}>
          <Formula latex={formula.formula_latex} />
          {formula.formula_description && (
            <p style={{ marginTop: 'var(--spacing-sm)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>{formula.formula_description}</p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-sm)', marginTop: 'var(--spacing-sm)' }}>
            {formula.conditions && (
              <div style={{ background: 'var(--color-warning-dim)', borderRadius: 'var(--radius-xs)', padding: '6px 10px' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-warning)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Conditions</div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 2 }}>{formula.conditions}</div>
              </div>
            )}
            {formula.units && (
              <div style={{ background: 'var(--color-info-dim)', borderRadius: 'var(--radius-xs)', padding: '6px 10px' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-info)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Units</div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>{formula.units}</div>
              </div>
            )}
          </div>
          {formula.example && (
            <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', marginTop: 'var(--spacing-sm)', border: '1px solid var(--color-border)' }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>Example</div>
              <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{formula.example}</div>
            </div>
          )}
          {formula.derivation && (
            <div style={{ background: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', padding: 'var(--spacing-sm) var(--spacing-md)', marginTop: 'var(--spacing-sm)', border: '1px solid var(--color-border)', fontFamily: 'var(--font-mono)', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4, fontFamily: 'var(--font-primary)' }}>Derivation</div>
              {formula.derivation}
            </div>
          )}
          <div style={{ marginTop: 'var(--spacing-md)', display: 'flex', gap: 'var(--spacing-sm)' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => onRevise(formula)}>
              Mark as {formula.revision_status === 'not_revised' ? 'Revising' : formula.revision_status === 'revising' ? 'Memorized' : 'Needs Review'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FormulaPage() {
  const { user } = useAuth();
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editFormula, setEditFormula] = useState(null);
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterRevision, setFilterRevision] = useState('');
  const [showFavsOnly, setShowFavsOnly] = useState(false);
  const [groupByChapter, setGroupByChapter] = useState(true);

  const fetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let q = db.formulas().select('*').eq('user_id', user.id).order('subject').order('chapter').order('created_at');
    if (filterSubject) q = q.eq('subject', filterSubject);
    if (filterRevision) q = q.eq('revision_status', filterRevision);
    const { data } = await q;
    if (data) setFormulas(data);
    setLoading(false);
  }, [user, filterSubject, filterRevision]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { id, ...rest } = form;
        await db.formulas().update(rest).eq('id', id).eq('user_id', user.id);
        toast.success('Formula updated');
      } else {
        await db.formulas().insert({ ...form, user_id: user.id });
        toast.success('Formula added! ∑');
      }
      setShowModal(false);
      setEditFormula(null);
      fetch();
    } catch (e) { toast.error(e.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this formula?')) return;
    await db.formulas().delete().eq('id', id).eq('user_id', user.id);
    setFormulas(fs => fs.filter(f => f.id !== id));
    toast.success('Deleted');
  };

  const handleToggleFav = async (formula) => {
    const newVal = !formula.is_favorite;
    await db.formulas().update({ is_favorite: newVal }).eq('id', formula.id).eq('user_id', user.id);
    setFormulas(fs => fs.map(f => f.id === formula.id ? { ...f, is_favorite: newVal } : f));
  };

  const handleRevise = async (formula) => {
    const next = { not_revised: 'revising', revising: 'memorized', memorized: 'not_revised' };
    const newStatus = next[formula.revision_status];
    await db.formulas().update({ revision_status: newStatus }).eq('id', formula.id).eq('user_id', user.id);
    setFormulas(fs => fs.map(f => f.id === formula.id ? { ...f, revision_status: newStatus } : f));
    toast.success(`Status → ${newStatus.replace(/_/g, ' ')}`);
  };

  const filtered = formulas.filter(f => {
    if (showFavsOnly && !f.is_favorite) return false;
    if (!search) return true;
    return [f.title, f.chapter, f.topic, f.formula_latex, f.formula_description].some(s => (s || '').toLowerCase().includes(search.toLowerCase()));
  });

  // Group by chapter
  const grouped = filtered.reduce((acc, f) => {
    const key = `${f.subject}|${f.chapter}`;
    if (!acc[key]) acc[key] = { subject: f.subject, chapter: f.chapter, items: [] };
    acc[key].items.push(f);
    return acc;
  }, {});

  const stats = {
    total: formulas.length,
    memorized: formulas.filter(f => f.revision_status === 'memorized').length,
    favorites: formulas.filter(f => f.is_favorite).length,
    pending: formulas.filter(f => f.revision_status === 'not_revised').length,
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Formula Vault</h1>
          <p className="page-subtitle">{stats.total} formulas · {stats.memorized} memorized · {stats.pending} to learn</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditFormula(null); setShowModal(true); }}>
          <Plus size={16} /> Add Formula
        </button>
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginBottom: 'var(--spacing-xl)' }}>
        <div className="stat-card">
          <div className="stat-label">Total Formulas</div>
          <div className="stat-value" style={{ color: 'var(--color-accent)' }}>{stats.total}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-success)' }}>Memorized</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.memorized}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(251,191,36,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-warning)' }}>Favorites</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.favorites}</div>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(248,113,113,0.3)' }}>
          <div className="stat-label" style={{ color: 'var(--color-danger)' }}>To Learn</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.pending}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-wrap" style={{ width: 240 }}>
          <Search size={14} className="search-icon" />
          <input placeholder="Search formulas..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
          <option value="">All Subjects</option>
          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
        </select>
        <select value={filterRevision} onChange={e => setFilterRevision(e.target.value)} style={{ width: 150 }}>
          <option value="">All Statuses</option>
          {REVISION_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <button className={`filter-chip ${showFavsOnly ? 'active' : ''}`} onClick={() => setShowFavsOnly(s => !s)}>
          ★ Favorites
        </button>
        <button className={`filter-chip ${groupByChapter ? 'active' : ''}`} onClick={() => setGroupByChapter(g => !g)}>
          Group by Chapter
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">∑</div>
          <div className="empty-state-title">{search ? 'No formulas found' : 'Formula Vault is empty'}</div>
          <div className="empty-state-desc">Add formulas to build your personal reference library</div>
          {!search && <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Add First Formula</button>}
        </div>
      ) : groupByChapter ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
          {Object.values(grouped).map(group => (
            <div key={`${group.subject}|${group.chapter}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 'var(--spacing-sm)' }}>
                <div className="color-dot" style={{ background: SUBJECT_COLORS[group.subject] || 'var(--color-accent)' }} />
                <span style={{ fontWeight: 800, fontSize: 'var(--font-size-sm)', color: SUBJECT_COLORS[group.subject] }}>{group.subject}</span>
                <span style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>›</span>
                <span style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>{group.chapter}</span>
                <span className="badge badge-accent">{group.items.length}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                {group.items.map(f => (
                  <FormulaCard key={f.id} formula={f}
                    onEdit={f => { setEditFormula(f); setShowModal(true); }}
                    onDelete={handleDelete}
                    onToggleFav={handleToggleFav}
                    onRevise={handleRevise}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {filtered.map(f => (
            <FormulaCard key={f.id} formula={f}
              onEdit={f => { setEditFormula(f); setShowModal(true); }}
              onDelete={handleDelete}
              onToggleFav={handleToggleFav}
              onRevise={handleRevise}
            />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditFormula(null); setShowModal(true); }}>∑</button>

      {showModal && (
        <FormulaModal formula={editFormula} onClose={() => { setShowModal(false); setEditFormula(null); }} onSave={handleSave} />
      )}
    </div>
  );
}
