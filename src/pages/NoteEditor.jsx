import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { ArrowLeft, Save, Pin, Star, Bold, Italic, Underline, List, ListOrdered, Heading1, Heading2, Code, Quote, Table, Minus } from 'lucide-react';

const NOTE_COLORS = [
  { value: 'default', bg: 'var(--color-surface)',           border: 'var(--color-border)'           },
  { value: 'blue',    bg: 'rgba(56,189,248,0.06)',          border: 'rgba(56,189,248,0.2)'          },
  { value: 'green',   bg: 'rgba(52,211,153,0.06)',          border: 'rgba(52,211,153,0.2)'          },
  { value: 'pink',    bg: 'rgba(244,114,182,0.06)',         border: 'rgba(244,114,182,0.2)'         },
  { value: 'yellow',  bg: 'rgba(251,191,36,0.06)',          border: 'rgba(251,191,36,0.2)'          },
  { value: 'purple',  bg: 'rgba(108,99,255,0.06)',          border: 'rgba(108,99,255,0.15)'         },
];

export default function NoteEditor() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const [note, setNote]           = useState(null);
  const [title, setTitle]         = useState('');
  const [saving, setSaving]       = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const editorRef   = useRef(null);
  const saveTimer   = useRef(null);
  const titleRef    = useRef(null);

  // Load note
  useEffect(() => {
    if (!id || !user) return;
    db.notes()
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()          // safe — won't throw if row missing
      .then(({ data, error }) => {
        if (error || !data) {
          toast.error('Note not found');
          navigate('/notes');
          return;
        }
        setNote(data);
        setTitle(data.title || 'Untitled Note');
        // Restore HTML content into contenteditable
        if (editorRef.current) {
          editorRef.current.innerHTML = data.content?.html || '';
        }
      });
  }, [id, user, navigate]);

  const saveNote = useCallback(async (extra = {}) => {
    if (!id || !user) return;
    setSaving(true);
    try {
      const html      = editorRef.current?.innerHTML || '';
      const text      = editorRef.current?.innerText || '';
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

      const { error } = await db.notes()
        .update({ title, content: { html }, content_text: text, word_count: wordCount, ...extra })
        .eq('id', id)
        .eq('user_id', user.id);

      if (!error) {
        setLastSaved(new Date());
        // Keep local note state in sync with any extra fields
        if (Object.keys(extra).length) setNote(n => ({ ...n, ...extra }));
      }
    } catch (e) {
      console.error('Save error', e);
    } finally {
      setSaving(false);
    }
  }, [id, user, title]);

  // Debounced autosave — rebuild when saveNote identity changes (title changed)
  const scheduleAutosave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveNote(), 1500);
  }, [saveNote]);

  // Cleanup timer on unmount
  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);

  const exec = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    editorRef.current?.focus();
    scheduleAutosave();
  };

  const insertHtml = (html) => {
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    scheduleAutosave();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') { e.preventDefault(); exec('insertText', '    '); }
  };

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); editorRef.current?.focus(); }
  };

  const handleBack = () => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveNote(); }
    navigate('/notes');
  };

  const togglePin  = async () => {
    const newVal = !note.is_pinned;
    await saveNote({ is_pinned: newVal });
    toast.success(newVal ? 'Note pinned' : 'Note unpinned');
  };

  const toggleFav  = async () => {
    const newVal = !note.is_favorite;
    await saveNote({ is_favorite: newVal });
    toast.success(newVal ? 'Added to favorites' : 'Removed from favorites');
  };

  const setColor = async (color) => {
    await saveNote({ color });
    setShowColorPicker(false);
  };

  // Close color picker when clicking outside
  useEffect(() => {
    if (!showColorPicker) return;
    const close = () => setShowColorPicker(false);
    document.addEventListener('click', close, { once: true });
    return () => document.removeEventListener('click', close);
  }, [showColorPicker]);

  if (!note) {
    return (
      <div className="flex-center" style={{ minHeight: 400 }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  const colorConfig = NOTE_COLORS.find(c => c.value === note.color) || NOTE_COLORS[0];

  const toolbarButtons = [
    { title: 'Bold',      icon: <Bold size={14} />,         cmd: 'bold'              },
    { title: 'Italic',    icon: <Italic size={14} />,       cmd: 'italic'            },
    { title: 'Underline', icon: <Underline size={14} />,    cmd: 'underline'         },
  ];

  return (
    <div className="animate-fade-in" style={{ maxWidth: 860, margin: '0 auto' }}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)', flexWrap: 'wrap' }}>
        <button className="btn btn-ghost btn-icon" onClick={handleBack} aria-label="Back to notes">
          <ArrowLeft size={18} />
        </button>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>
          {saving ? '⏳ Saving…' : lastSaved ? `✓ Saved ${format(lastSaved, 'HH:mm')}` : ''}
        </span>
        <button className="btn btn-ghost btn-icon" onClick={togglePin}  title={note.is_pinned   ? 'Unpin'       : 'Pin'}      aria-label="Toggle pin">
          <Pin  size={16} style={{ color: note.is_pinned   ? 'var(--color-warning)' : undefined }} />
        </button>
        <button className="btn btn-ghost btn-icon" onClick={toggleFav}  title={note.is_favorite ? 'Unfavorite'  : 'Favorite'} aria-label="Toggle favorite">
          <Star size={16} style={{ color: note.is_favorite ? 'var(--color-warning)' : undefined, fill: note.is_favorite ? 'var(--color-warning)' : 'none' }} />
        </button>

        {/* Color picker */}
        <div style={{ position: 'relative' }}>
          <button
            className="btn btn-ghost btn-icon"
            onClick={e => { e.stopPropagation(); setShowColorPicker(s => !s); }}
            aria-label="Note color"
          >
            <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--color-accent)', border: '2px solid white' }} />
          </button>
          {showColorPicker && (
            <div
              className="dropdown"
              style={{ right: 0, padding: 'var(--spacing-sm)', display: 'flex', gap: 6, minWidth: 'auto' }}
              onClick={e => e.stopPropagation()}
            >
              {NOTE_COLORS.map(c => (
                <div
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  style={{ width: 24, height: 24, borderRadius: '50%', background: c.value === 'default' ? 'var(--color-surface-2)' : c.bg.replace('0.06', '0.6'), cursor: 'pointer', border: `2px solid ${c.border}`, transition: 'transform 150ms' }}
                />
              ))}
            </div>
          )}
        </div>

        <button className="btn btn-primary btn-sm" onClick={() => saveNote()} disabled={saving}>
          <Save size={14} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      {/* Editor card */}
      <div style={{ background: colorConfig.bg, border: `1px solid ${colorConfig.border}`, borderRadius: 'var(--radius-xl)', overflow: 'hidden', boxShadow: 'var(--shadow-medium)' }}>
        {/* Toolbar */}
        <div style={{ padding: '8px 16px', borderBottom: `1px solid ${colorConfig.border}`, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {toolbarButtons.map(btn => (
            <button key={btn.cmd} className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec(btn.cmd)} title={btn.title} aria-label={btn.title}>
              {btn.icon}
            </button>
          ))}
          <div className="divider-v" style={{ height: 20, margin: '0 4px' }} />
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('formatBlock', 'h1')} title="Heading 1" aria-label="Heading 1"><Heading1 size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('formatBlock', 'h2')} title="Heading 2" aria-label="Heading 2"><Heading2 size={14} /></button>
          <div className="divider-v" style={{ height: 20, margin: '0 4px' }} />
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('insertUnorderedList')} title="Bullet list"   aria-label="Bullet list"><List         size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('insertOrderedList')}   title="Numbered list" aria-label="Numbered list"><ListOrdered size={14} /></button>
          <div className="divider-v" style={{ height: 20, margin: '0 4px' }} />
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('formatBlock', 'blockquote')} title="Quote"      aria-label="Blockquote"><Quote size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => exec('formatBlock', 'pre')}        title="Code block"  aria-label="Code block"><Code  size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }} onClick={() => insertHtml('<hr/>')} title="Divider" aria-label="Horizontal rule"><Minus size={14} /></button>
          <button className="btn btn-ghost btn-icon" style={{ padding: 5 }}
            onClick={() => insertHtml('<table border="1" style="border-collapse:collapse;width:100%;"><tr><td style="padding:6px 10px;">Cell</td><td style="padding:6px 10px;">Cell</td></tr><tr><td style="padding:6px 10px;">Cell</td><td style="padding:6px 10px;">Cell</td></tr></table><br/>')}
            title="Table" aria-label="Insert table"
          ><Table size={14} /></button>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)', fontWeight: 600 }}>{note.word_count || 0} words</span>
        </div>

        {/* Title */}
        <div style={{ padding: '24px 28px 0' }}>
          <input
            ref={titleRef}
            value={title}
            onChange={e => { setTitle(e.target.value); scheduleAutosave(); }}
            onKeyDown={handleTitleKeyDown}
            placeholder="Note title…"
            style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 'var(--font-size-2xl)', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--color-text-primary)', padding: 0, marginBottom: 4, fontFamily: 'var(--font-primary)' }}
            aria-label="Note title"
          />
          <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)', marginBottom: 12, fontWeight: 600 }}>
            Last edited {format(new Date(note.updated_at), 'EEEE, dd MMMM yyyy, HH:mm')}
          </div>
          <div style={{ height: 1, background: colorConfig.border, marginBottom: 16 }} />
        </div>

        {/* Content editable */}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          className="rich-editor"
          style={{ minHeight: 400, padding: '0 28px 32px', outline: 'none', background: 'transparent' }}
          onInput={scheduleAutosave}
          onKeyDown={handleKeyDown}
          data-placeholder="Start writing…"
          aria-label="Note content"
          role="textbox"
          aria-multiline="true"
        />
      </div>

      <style>{`
        .rich-editor:empty::before {
          content: attr(data-placeholder);
          color: var(--color-text-tertiary);
          pointer-events: none;
        }
        .rich-editor table { border-color: var(--color-border); }
        .rich-editor td, .rich-editor th { border-color: var(--color-border); }
      `}</style>
    </div>
  );
}
