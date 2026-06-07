import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format, isPast, isToday, isTomorrow } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Search, CheckSquare, Square, Trash2, Edit } from 'lucide-react';

const STATUSES   = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['urgent', 'high', 'medium', 'low'];
const PRIORITY_LABEL = { urgent: '🔴 Urgent', high: '🟠 High', medium: '🔵 Medium', low: '⚪ Low' };
const SUBJECTS   = ['Physics', 'Chemistry', 'Mathematics', 'General'];

/* ── Confirm dialog replaced with a tiny toast-based confirm ── */
function useConfirm() {
  return useCallback((msg) => window.confirm(msg), []);
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: '', description: '', subject: '', chapter: '', topic: '',
    priority: 'medium', status: 'todo', due_date: '', tags: '',
    estimated_minutes: '',
    ...task,
    tags: Array.isArray(task?.tags) ? task.tags.join(', ') : (task?.tags || ''),
  });

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSave = () => {
    if (!form.title.trim()) { toast.error('Task title is required'); return; }
    onSave({
      ...form,
      due_date: form.due_date || null,
      tags: typeof form.tags === 'string'
        ? form.tags.split(',').map(t => t.trim()).filter(Boolean)
        : (form.tags || []),
      estimated_minutes: form.estimated_minutes ? parseInt(form.estimated_minutes, 10) : null,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800, fontSize: 'var(--font-size-lg)' }}>
            {task?.id ? 'Edit Task' : 'New Task'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Task Title *</label>
            <input placeholder="What needs to be done?" value={form.title} onChange={set('title')} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea placeholder="Add details…" value={form.description} onChange={set('description')} rows={3} style={{ resize: 'vertical' }} />
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select value={form.subject} onChange={set('subject')}>
                <option value="">Select Subject</option>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Chapter</label>
              <input placeholder="e.g. Kinematics" value={form.chapter} onChange={set('chapter')} />
            </div>
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select value={form.status} onChange={set('status')}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
          <div className="input-row">
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="datetime-local" value={form.due_date?.slice?.(0, 16) || ''} onChange={set('due_date')} />
            </div>
            <div className="form-group">
              <label className="form-label">Estimated Time (min)</label>
              <input type="number" placeholder="60" value={form.estimated_minutes} onChange={set('estimated_minutes')} min={1} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Tags (comma separated)</label>
            <input placeholder="revision, important, exam" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={set('tags')} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {task?.id ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const priorityBorder = {
    urgent: 'var(--color-danger)', high: 'var(--color-warning)',
    medium: 'var(--color-info)',   low:  'var(--color-surface-3)',
  };
  const dueDateColor =
    task.due_date && isPast(new Date(task.due_date)) && task.status !== 'done'
      ? 'var(--color-danger)'
      : task.due_date && isToday(new Date(task.due_date))
        ? 'var(--color-warning)'
        : 'var(--color-text-tertiary)';

  return (
    <div className="card card-xs" style={{ borderLeft: `3px solid ${priorityBorder[task.priority] || 'var(--color-surface-3)'}` }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--spacing-sm)' }}>
        <button
          className="btn btn-ghost"
          style={{ padding: 2, flexShrink: 0, marginTop: 2 }}
          onClick={() => onToggle(task)}
          aria-label={task.status === 'done' ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.status === 'done'
            ? <CheckSquare size={18} style={{ color: 'var(--color-success)' }} />
            : <Square      size={18} style={{ color: 'var(--color-text-tertiary)' }} />}
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{
            fontWeight: 600, fontSize: 'var(--font-size-sm)',
            textDecoration: task.status === 'done' ? 'line-through' : 'none',
            color: task.status === 'done' ? 'var(--color-text-tertiary)' : 'var(--color-text-primary)',
            display: 'block',
          }} className="truncate">
            {task.title}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4, alignItems: 'center' }}>
            {task.subject  && <span className="tag" style={{ fontSize: 10 }}>{task.subject}</span>}
            {task.chapter  && <span className="tag" style={{ fontSize: 10 }}>{task.chapter}</span>}
            {task.due_date && (
              <span style={{ fontSize: 10, fontWeight: 600, color: dueDateColor }}>
                {isToday(new Date(task.due_date))
                  ? 'Today'
                  : isTomorrow(new Date(task.due_date))
                    ? 'Tomorrow'
                    : format(new Date(task.due_date), 'dd MMM')}
              </span>
            )}
            {(task.tags || []).map(tag => <span key={tag} className="tag" style={{ fontSize: 10 }}>#{tag}</span>)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={() => onEdit(task)}    aria-label="Edit">   <Edit    size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={() => onDelete(task.id)} aria-label="Delete"><Trash2  size={14} /></button>
        </div>
      </div>
    </div>
  );
}

function KanbanView({ tasks, onToggle, onEdit, onDelete }) {
  const cols = [
    { key: 'todo',        label: '📋 To Do',      color: 'var(--color-info)'    },
    { key: 'in_progress', label: '⚡ In Progress', color: 'var(--color-warning)' },
    { key: 'done',        label: '✅ Done',        color: 'var(--color-success)' },
  ];
  return (
    <div className="kanban-board">
      {cols.map(col => {
        const colTasks = tasks.filter(t => t.status === col.key);
        return (
          <div key={col.key} className="kanban-col">
            <div className="kanban-col-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                <span className="kanban-col-title" style={{ color: col.color }}>{col.label}</span>
              </div>
              <span className="badge badge-accent">{colTasks.length}</span>
            </div>
            {colTasks.map(t => (
              <TaskCard key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
            ))}
            {colTasks.length === 0 && (
              <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)', color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>Empty</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function TasksPage() {
  const { user }   = useAuth();
  const confirm    = useConfirm();
  const [tasks, setTasks]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [view, setView]           = useState('list');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask]   = useState(null);
  const [search, setSearch]               = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus]   = useState('');

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let q = db.tasks()
      .select('*')
      .eq('user_id', user.id)
      .is('parent_id', null)
      .order('order_index')
      .order('created_at', { ascending: false });
    if (filterStatus)   q = q.eq('status',   filterStatus);
    if (filterSubject)  q = q.eq('subject',  filterSubject);
    if (filterPriority) q = q.eq('priority', filterPriority);
    const { data, error } = await q;
    if (!error && data) setTasks(data);
    setLoading(false);
  }, [user, filterStatus, filterSubject, filterPriority]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleSave = async (form) => {
    try {
      if (form.id) {
        const { error } = await db.tasks().update(form).eq('id', form.id).eq('user_id', user.id);
        if (error) throw error;
        toast.success('Task updated');
      } else {
        const { error } = await db.tasks().insert({ ...form, user_id: user.id });
        if (error) throw error;
        toast.success('Task created');
      }
      setShowModal(false);
      setEditTask(null);
      fetchTasks();
    } catch (e) { toast.error(e.message); }
  };

  const handleToggle = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    const { error } = await db.tasks()
      .update({ status: newStatus, completed_at: newStatus === 'done' ? new Date().toISOString() : null })
      .eq('id', task.id)
      .eq('user_id', user.id);
    if (!error) {
      setTasks(ts => ts.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      if (newStatus === 'done') toast.success('Task completed! 🎉');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    const { error } = await db.tasks().delete().eq('id', id).eq('user_id', user.id);
    if (!error) { setTasks(ts => ts.filter(t => t.id !== id)); toast.success('Task deleted'); }
    else toast.error('Failed to delete task');
  };

  const filtered = tasks.filter(t =>
    !search ||
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    (t.chapter || '').toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total:  tasks.length,
    done:   tasks.filter(t => t.status === 'done').length,
    urgent: tasks.filter(t => t.priority === 'urgent' && t.status !== 'done').length,
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">
            {stats.done}/{stats.total} completed{stats.urgent > 0 ? ` · ${stats.urgent} urgent` : ''}
          </p>
        </div>
        <div className="page-actions">
          <div className="tabs">
            {[{ v: 'list', l: 'List' }, { v: 'kanban', l: 'Kanban' }].map(({ v, l }) => (
              <button key={v} className={`tab ${view === v ? 'active' : ''}`} onClick={() => setView(v)}>{l}</button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => { setEditTask(null); setShowModal(true); }}>
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-wrap" style={{ width: 220 }}>
          <Search size={14} className="search-icon" />
          <input placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)} style={{ width: 140 }}>
          <option value="">All Subjects</option>
          {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={{ width: 130 }}>
          <option value="">All Priorities</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 130 }}>
          <option value="">All Status</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        {(search || filterSubject || filterPriority || filterStatus) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterSubject(''); setFilterPriority(''); setFilterStatus(''); }}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 60, borderRadius: 'var(--radius-md)' }} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">✅</div>
          <div className="empty-state-title">{search ? 'No tasks found' : 'No tasks yet'}</div>
          <div className="empty-state-desc">{search ? 'Try a different search term' : 'Create your first task to get started'}</div>
          {!search && (
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Add Task
            </button>
          )}
        </div>
      ) : view === 'kanban' ? (
        <KanbanView
          tasks={filtered}
          onToggle={handleToggle}
          onEdit={t => { setEditTask(t); setShowModal(true); }}
          onDelete={handleDelete}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
          {PRIORITIES.filter(p => filtered.some(t => t.priority === p)).map(priority => (
            <div key={priority}>
              <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, marginTop: 4 }}>
                {PRIORITY_LABEL[priority]} ({filtered.filter(t => t.priority === priority).length})
              </div>
              {filtered.filter(t => t.priority === priority).map(task => (
                <div key={task.id} style={{ marginBottom: 'var(--spacing-xs)' }}>
                  <TaskCard
                    task={task}
                    onToggle={handleToggle}
                    onEdit={t => { setEditTask(t); setShowModal(true); }}
                    onDelete={handleDelete}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <button className="fab" onClick={() => { setEditTask(null); setShowModal(true); }} aria-label="Add task">＋</button>

      {showModal && (
        <TaskModal
          task={editTask}
          onClose={() => { setShowModal(false); setEditTask(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
