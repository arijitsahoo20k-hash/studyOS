import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Plus, Search, Folder, FolderPlus, BookOpen, Star, Pin, Trash2, ChevronRight, ChevronDown, Grid, List } from 'lucide-react';

const NOTE_COLORS = [
  { value: 'default', bg: 'var(--color-surface)',    border: 'var(--color-border)'       },
  { value: 'blue',    bg: 'rgba(56,189,248,0.08)',   border: 'rgba(56,189,248,0.3)'      },
  { value: 'green',   bg: 'rgba(52,211,153,0.08)',   border: 'rgba(52,211,153,0.3)'      },
  { value: 'pink',    bg: 'rgba(244,114,182,0.08)',  border: 'rgba(244,114,182,0.3)'     },
  { value: 'yellow',  bg: 'rgba(251,191,36,0.08)',   border: 'rgba(251,191,36,0.3)'      },
  { value: 'purple',  bg: 'rgba(108,99,255,0.08)',   border: 'rgba(108,99,255,0.2)'      },
];

function FolderModal({ folder, onClose, onSave }) {
  const [name, setName]   = useState(folder?.name  || '');
  const [color, setColor] = useState(folder?.color || '#6C63FF');

  const handleSave = () => {
    if (!name.trim()) { toast.error('Folder name is required'); return; }
    onSave({ ...folder, name: name.trim(), color });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontWeight: 800 }}>{folder?.id ? 'Rename Folder' : 'New Folder'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Folder Name</label>
            <input
              placeholder="e.g. Physics Notes"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleSave()}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['#6C63FF', '#38BDF8', '#34D399', '#F472B6', '#FBBF24', '#F87171'].map(c => (
                <div
                  key={c}
                  onClick={() => setColor(c)}
                  style={{ width: 28, height: 28, borderRadius: '50%', background: c, cursor: 'pointer', border: color === c ? '3px solid white' : '2px solid transparent', boxShadow: color === c ? `0 0 0 2px ${c}` : 'none', transition: 'all 150ms' }}
                  role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setColor(c)}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {folder?.id ? 'Save' : 'Create Folder'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NoteCard({ note, view, onClick, onDelete, onTogglePin, onToggleFav }) {
  const colorConfig = NOTE_COLORS.find(c => c.value === note.color) || NOTE_COLORS[0];
  const preview     = note.content_text?.slice(0, 140) || '';

  if (view === 'list') {
    return (
      <div
        className="card card-xs"
        style={{ cursor: 'pointer', background: colorConfig.bg, borderColor: colorConfig.border, display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}
        onClick={onClick} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onClick()}
      >
        <BookOpen size={18} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }} className="truncate">{note.title}</div>
          <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
            {format(new Date(note.updated_at), 'dd MMM yyyy')} · {note.word_count || 0} words
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onTogglePin(note); }} title={note.is_pinned ? 'Unpin' : 'Pin'} aria-label="Toggle pin">
            <Pin size={12} style={{ color: note.is_pinned ? 'var(--color-warning)' : undefined }} />
          </button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onToggleFav(note); }} title={note.is_favorite ? 'Unfavorite' : 'Favorite'} aria-label="Toggle favorite">
            <Star size={12} style={{ color: note.is_favorite ? 'var(--color-warning)' : undefined, fill: note.is_favorite ? 'var(--color-warning)' : 'none' }} />
          </button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 4, color: 'var(--color-danger)' }} onClick={e => { e.stopPropagation(); onDelete(note.id); }} aria-label="Delete note">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="card"
      style={{ cursor: 'pointer', background: colorConfig.bg, borderColor: colorConfig.border, position: 'relative', minHeight: 140 }}
      onClick={onClick} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      {(note.is_pinned || note.is_favorite) && (
        <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 4 }}>
          {note.is_pinned    && <Pin  size={12} style={{ color: 'var(--color-warning)' }} />}
          {note.is_favorite  && <Star size={12} style={{ color: 'var(--color-warning)', fill: 'var(--color-warning)' }} />}
        </div>
      )}
      <div style={{ fontWeight: 700, fontSize: 'var(--font-size-md)', marginBottom: 6 }} className="truncate">{note.title}</div>
      {preview && (
        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', lineHeight: 1.5 }}>
          {preview}
        </div>
      )}
      <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>{format(new Date(note.updated_at), 'dd MMM')}</span>
        <button className="btn btn-ghost btn-icon" style={{ padding: 4 }} onClick={e => { e.stopPropagation(); onDelete(note.id); }} aria-label="Delete note">
          <Trash2 size={11} style={{ color: 'var(--color-danger)' }} />
        </button>
      </div>
    </div>
  );
}

function FolderTree({ folders, selectedFolder, onSelect, onNewFolder }) {
  const [expanded, setExpanded] = useState(new Set());

  const rootFolders = folders.filter(f => !f.parent_id);
  const getChildren = id => folders.filter(f => f.parent_id === id);

  const renderFolder = (folder, depth = 0) => {
    const children   = getChildren(folder.id);
    const isExpanded = expanded.has(folder.id);
    const isSelected = selectedFolder === folder.id;
    return (
      <div key={folder.id}>
        <div
          className={`nav-item ${isSelected ? 'active' : ''}`}
          style={{ paddingLeft: `${8 + depth * 16}px`, gap: 4 }}
          onClick={() => onSelect(folder.id)}
          role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onSelect(folder.id)}
        >
          {children.length > 0 && (
            <button
              onClick={e => { e.stopPropagation(); setExpanded(s => { const n = new Set(s); n.has(folder.id) ? n.delete(folder.id) : n.add(folder.id); return n; }); }}
              style={{ padding: 0, background: 'none', border: 'none', display: 'flex', alignItems: 'center', cursor: 'pointer', color: 'inherit' }}
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
          )}
          <Folder size={14} style={{ color: folder.color || 'var(--color-accent)', flexShrink: 0 }} />
          <span className="nav-label truncate" style={{ fontSize: 'var(--font-size-xs)' }}>{folder.name}</span>
        </div>
        {isExpanded && children.map(c => renderFolder(c, depth + 1))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div
        className={`nav-item ${selectedFolder === null ? 'active' : ''}`}
        onClick={() => onSelect(null)}
        role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onSelect(null)}
      >
        <BookOpen size={14} />
        <span className="nav-label" style={{ fontSize: 'var(--font-size-xs)' }}>All Notes</span>
      </div>
      {rootFolders.map(f => renderFolder(f))}
      <button className="nav-item" style={{ color: 'var(--color-accent)', border: 'none', background: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }} onClick={onNewFolder}>
        <FolderPlus size={14} />
        <span className="nav-label" style={{ fontSize: 'var(--font-size-xs)' }}>New Folder</span>
      </button>
    </div>
  );
}

export default function NotesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notes, setNotes]         = useState([]);
  const [folders, setFolders]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [search, setSearch]       = useState('');
  const [view, setView]           = useState('grid');
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editFolder, setEditFolder]           = useState(null);
  const [showFavorites, setShowFavorites]     = useState(false);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [{ data: ns, error: ne }, { data: fs }] = await Promise.all([
      db.notes()
        .select('id,title,content_text,color,is_pinned,is_favorite,is_archived,folder_id,tags,word_count,created_at,updated_at,subject')
        .eq('user_id', user.id)
        .eq('is_archived', false)
        .order('is_pinned', { ascending: false })
        .order('updated_at',  { ascending: false }),
      db.noteFolders().select('*').eq('user_id', user.id).order('order_index'),
    ]);
    if (!ne && ns) setNotes(ns);
    if (fs) setFolders(fs);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const createNote = async (folderId = selectedFolder) => {
    const { data, error } = await db.notes()
      .insert({ user_id: user.id, title: 'Untitled Note', folder_id: folderId, content: {}, content_text: '' })
      .select()
      .maybeSingle();
    if (!error && data) navigate(`/notes/${data.id}`);
    else toast.error('Failed to create note');
  };

  const deleteNote = async (id) => {
    if (!window.confirm('Delete this note? This cannot be undone.')) return;
    const { error } = await db.notes().delete().eq('id', id).eq('user_id', user.id);
    if (!error) { setNotes(n => n.filter(x => x.id !== id)); toast.success('Note deleted'); }
    else toast.error('Failed to delete note');
  };

  const togglePin = async (note) => {
    const newVal = !note.is_pinned;
    const { error } = await db.notes().update({ is_pinned: newVal }).eq('id', note.id).eq('user_id', user.id);
    if (!error) setNotes(ns => ns.map(n => n.id === note.id ? { ...n, is_pinned: newVal } : n));
  };

  const toggleFav = async (note) => {
    const newVal = !note.is_favorite;
    const { error } = await db.notes().update({ is_favorite: newVal }).eq('id', note.id).eq('user_id', user.id);
    if (!error) setNotes(ns => ns.map(n => n.id === note.id ? { ...n, is_favorite: newVal } : n));
  };

  const saveFolder = async (form) => {
    try {
      if (form.id) {
        const { error } = await db.noteFolders().update({ name: form.name, color: form.color }).eq('id', form.id).eq('user_id', user.id);
        if (error) throw error;
        toast.success('Folder renamed');
      } else {
        const { error } = await db.noteFolders().insert({ user_id: user.id, name: form.name, color: form.color });
        if (error) throw error;
        toast.success('Folder created');
      }
      setShowFolderModal(false);
      setEditFolder(null);
      fetchAll();
    } catch (e) { toast.error(e.message); }
  };

  const filtered = notes.filter(n => {
    if (showFavorites && !n.is_favorite) return false;
    if (selectedFolder !== null && n.folder_id !== selectedFolder) return false;
    if (search && !n.title.toLowerCase().includes(search.toLowerCase()) && !(n.content_text || '').toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const pinned = filtered.filter(n =>  n.is_pinned);
  const rest   = filtered.filter(n => !n.is_pinned);
  const noteGrid = { display: 'grid', gridTemplateColumns: view === 'grid' ? 'repeat(auto-fill, minmax(200px, 1fr))' : '1fr', gap: 'var(--spacing-sm)' };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', gap: 'var(--spacing-lg)', minHeight: 0 }}>
      {/* Sidebar */}
      <div style={{ width: 200, flexShrink: 0 }}>
        <div style={{ marginBottom: 'var(--spacing-sm)', fontSize: 'var(--font-size-xs)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-text-tertiary)', padding: '0 var(--spacing-sm)' }}>
          Folders
        </div>
        <FolderTree
          folders={folders}
          selectedFolder={selectedFolder}
          onSelect={setSelectedFolder}
          onNewFolder={() => { setEditFolder(null); setShowFolderModal(true); }}
        />
        <div className="divider" />
        <button
          className={`nav-item ${showFavorites ? 'active' : ''}`}
          onClick={() => setShowFavorites(s => !s)}
          style={{ width: '100%', border: 'none', background: 'none', cursor: 'pointer' }}
        >
          <Star size={14} style={{ color: showFavorites ? 'var(--color-warning)' : undefined }} />
          <span className="nav-label" style={{ fontSize: 'var(--font-size-xs)' }}>Favorites</span>
        </button>
      </div>

      {/* Main area */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="page-header">
          <div>
            <h1 className="page-title">Notebook</h1>
            <p className="page-subtitle">{filtered.length} notes</p>
          </div>
          <div className="page-actions">
            <div className="tabs">
              <button className={`tab ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} aria-label="Grid view"><Grid size={14} /></button>
              <button className={`tab ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} aria-label="List view"><List size={14} /></button>
            </div>
            <button className="btn btn-primary" onClick={() => createNote()}>
              <Plus size={16} /> New Note
            </button>
          </div>
        </div>

        <div className="filters-bar">
          <div className="search-wrap" style={{ flex: 1, maxWidth: 320 }}>
            <Search size={14} className="search-icon" />
            <input placeholder="Search notes…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={noteGrid}>
            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skeleton" style={{ height: view === 'grid' ? 160 : 64, borderRadius: 'var(--radius-lg)' }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <div className="empty-state-title">{search ? 'No notes found' : 'No notes yet'}</div>
            <div className="empty-state-desc">Create your first note to start building your knowledge base</div>
            {!search && <button className="btn btn-primary" onClick={() => createNote()}><Plus size={16} /> New Note</button>}
          </div>
        ) : (
          <div>
            {pinned.length > 0 && (
              <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Pin size={10} /> Pinned
                </div>
                <div style={noteGrid}>
                  {pinned.map(n => (
                    <NoteCard key={n.id} note={n} view={view}
                      onClick={() => navigate(`/notes/${n.id}`)}
                      onDelete={deleteNote} onTogglePin={togglePin} onToggleFav={toggleFav}
                    />
                  ))}
                </div>
              </div>
            )}
            {rest.length > 0 && (
              <div>
                {pinned.length > 0 && (
                  <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: 800, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                    All Notes
                  </div>
                )}
                <div style={noteGrid}>
                  {rest.map(n => (
                    <NoteCard key={n.id} note={n} view={view}
                      onClick={() => navigate(`/notes/${n.id}`)}
                      onDelete={deleteNote} onTogglePin={togglePin} onToggleFav={toggleFav}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <button className="fab" onClick={() => createNote()} aria-label="New note">＋</button>

      {showFolderModal && (
        <FolderModal
          folder={editFolder}
          onClose={() => { setShowFolderModal(false); setEditFolder(null); }}
          onSave={saveFolder}
        />
      )}
    </div>
  );
}
