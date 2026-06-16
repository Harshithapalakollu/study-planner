import React, { useState, useMemo, useEffect } from 'react';
import { Subject, Note } from '../types';
import { LucideIcon } from './LucideIcon';
import { motion, AnimatePresence } from 'motion/react';

interface NotesAndResourcesProps {
  subjects: Subject[];
  notes: Note[];
  onAddNote: (title: string, content: string, subjectId?: string) => void;
  onUpdateNote: (id: string, title: string, content: string, subjectId?: string) => void;
  onDeleteNote: (id: string) => void;
}

// Client-side quick Markdown parser to avoid React 19 package collision
export const parseMarkdownToTSX = (text: string) => {
  if (!text) return <p className="text-neutral-400 italic">Start writing something above to see live preview...</p>;
  
  const lines = text.split('\n');
  let inList = false;
  const elements: React.ReactNode[] = [];

  lines.forEach((line, idx) => {
    // Trim empty spacer lines
    if (line.trim() === '') {
      elements.push(<div key={`spacer-${idx}`} className="h-2" />);
      return;
    }

    // Bold/Italics parsing regex
    const parseInlineStyles = (txt: string) => {
      // replace **bold** with strong
      let formatted: React.ReactNode[] = [];
      const parts = txt.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/);
      return parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={pIdx} className="font-extrabold text-neutral-800 dark:text-white">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return <em key={pIdx} className="italic text-neutral-700 dark:text-neutral-300">{part.slice(1, -1)}</em>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={pIdx} className="font-mono bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded text-xs text-red-500">{part.slice(1, -1)}</code>;
        }
        return part;
      });
    };

    // Headings
    if (line.startsWith('# ')) {
      elements.push(<h1 key={idx} className="text-xl font-extrabold border-b pb-1 mt-4 mb-2 text-neutral-800 dark:text-neutral-100">{parseInlineStyles(line.slice(2))}</h1>);
      return;
    }
    if (line.startsWith('## ')) {
      elements.push(<h2 key={idx} className="text-lg font-bold mt-3 mb-1.5 text-neutral-800 dark:text-neutral-200">{parseInlineStyles(line.slice(3))}</h2>);
      return;
    }
    if (line.startsWith('### ')) {
      elements.push(<h3 key={idx} className="text-sm font-bold mt-2.5 mb-1.5 text-neutral-700 dark:text-neutral-300 uppercase tracking-wide">{parseInlineStyles(line.slice(4))}</h3>);
      return;
    }

    // Blockquotes
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={idx} className="border-l-4 border-violet-400 pl-3 py-1 my-2 bg-neutral-50 dark:bg-neutral-850 text-neutral-600 dark:text-neutral-400 text-xs italic">
          {parseInlineStyles(line.slice(2))}
        </blockquote>
      );
      return;
    }

    // Checkbox checklist items
    if (line.startsWith('- [ ] ')) {
      elements.push(
        <div key={idx} className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 py-0.5">
          <input type="checkbox" disabled className="rounded border-neutral-300" />
          <span>{parseInlineStyles(line.slice(6))}</span>
        </div>
      );
      return;
    }
    if (line.startsWith('- [x] ')) {
      elements.push(
        <div key={idx} className="flex items-center gap-2 text-xs text-neutral-400 dark:text-neutral-500 py-0.5">
          <input type="checkbox" checked disabled className="rounded border-neutral-300" />
          <span className="line-through">{parseInlineStyles(line.slice(6))}</span>
        </div>
      );
      return;
    }

    // Unordered lists
    if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={idx} className="ml-4 list-disc text-xs text-neutral-600 dark:text-neutral-300 py-0.5">
          {parseInlineStyles(line.slice(2))}
        </li>
      );
      return;
    }

    // Standard paragraph line block
    elements.push(<p key={idx} className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed font-normal py-0.5">{parseInlineStyles(line)}</p>);
  });

  return <div className="space-y-1">{elements}</div>;
};

export const NotesAndResources = ({
  subjects,
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote
}: NotesAndResourcesProps) => {
  const [search, setSearch] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id || null);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor'); // for mobile views

  // Local state for active note edits to allow clean text entry (saves back upstream)
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editSubjectId, setEditSubjectId] = useState<string>('');

  const activeNote = useMemo(() => {
    return notes.find(n => n.id === selectedNoteId);
  }, [notes, selectedNoteId]);

  // Sync edits when activeNote shifts
  useEffect(() => {
    if (activeNote) {
      setEditTitle(activeNote.title);
      setEditContent(activeNote.content);
      setEditSubjectId(activeNote.subjectId || '');
    } else {
      setEditTitle('');
      setEditContent('');
      setEditSubjectId('');
    }
  }, [selectedNoteId, activeNote]);

  // Filter notes based on keyword search
  const filteredNotes = notes.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                          n.content.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const handleSave = () => {
    if (!editTitle.trim()) return;
    if (selectedNoteId) {
      onUpdateNote(selectedNoteId, editTitle, editContent, editSubjectId || undefined);
    }
  };

  const handleCreateNew = () => {
    onAddNote('Untitled Study Note', '# New Study Note \n\nType some markdown here in your editor...', subjects[0]?.id);
    // Auto-select latest note (which will be added to the notes array)
  };

  // Sync latest created note to open automatically
  useEffect(() => {
    if (notes.length > 0 && !selectedNoteId) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5" id="notes-module-stage">
      {/* Sidebar List Row (columns 1 to 4) */}
      <div className="md:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-4 shadow-2xs space-y-4" id="notes-explorer">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-neutral-800 dark:text-neutral-100">Study Journal</h3>
          <button
            onClick={handleCreateNew}
            className="p-1 px-2.5 rounded-lg bg-violet-50 border border-violet-100 text-violet-700 hover:bg-violet-100 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer dark:bg-violet-950/40 dark:border-violet-900/50 dark:text-violet-300 shadow-[0_2px_8px_0_rgba(124,58,237,0.06)]"
            id="create-note-btn"
          >
            <LucideIcon name="PenTool" size={12} /> New Notes
          </button>
        </div>

        {/* Search Notes Box */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-400 pointer-events-none">
            <LucideIcon name="Search" size={13} />
          </span>
          <input
            type="text"
            placeholder="Query keyword search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 p-2 text-xs rounded-xl border border-neutral-200 dark:border-slate-800 bg-transparent focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </div>

        {/* Note selection tabs */}
        <div className="space-y-1.5 max-h-[380px] overflow-y-auto" id="notes-scroller-track">
          {filteredNotes.length === 0 ? (
            <p className="text-[11px] text-neutral-400 text-center py-6">No study files matched criteria</p>
          ) : (
            filteredNotes.map((note) => {
              const sub = subjects.find(s => s.id === note.subjectId);
              const isSelected = note.id === selectedNoteId;
              
              return (
                <button
                  key={note.id}
                  onClick={() => setSelectedNoteId(note.id)}
                  type="button"
                  className={`w-full text-left p-3 rounded-xl border transition-all relative flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-neutral-50 border-neutral-350 dark:bg-neutral-800 dark:border-neutral-700'
                      : 'bg-transparent border-neutral-100 hover:border-neutral-200 dark:border-neutral-850/40'
                  }`}
                  id={`note-nav-${note.id}`}
                >
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-neutral-700 dark:text-neutral-105 truncate">{note.title}</h4>
                    <p className="text-[10px] text-neutral-400 line-clamp-1">{note.content.replace(/[#*`>]/g, '')}</p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-dotted border-neutral-100 dark:border-neutral-800 w-full">
                    {sub && (
                      <span className="text-[9px] font-semibold text-neutral-400 inline-flex items-center gap-1">
                        <span className={`w-1 h-1 rounded-full ${sub.color.split(' ')[0] || 'bg-neutral-400'}`} />
                        {sub.name}
                      </span>
                    )}
                    <span className="text-[9px] font-mono text-neutral-400">
                      Sync: {new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Editor & Preview Workspace (columns 5 to 12) */}
      <div className="md:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 rounded-3xl p-5 shadow-2xs space-y-4 flex flex-col justify-between" id="notes-workspace shadow-sm">
        {selectedNoteId && activeNote ? (
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            {/* Header controls row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-105 dark:border-neutral-805">
              <div className="flex-1 flex gap-2">
                {/* Subject picker */}
                <select
                  value={editSubjectId}
                  onChange={(e) => {
                    setEditSubjectId(e.target.value);
                    onUpdateNote(selectedNoteId, editTitle, editContent, e.target.value || undefined);
                  }}
                  className="p-1 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent text-[11px] font-medium focus:outline-none dark:bg-neutral-900"
                >
                  <option value="">No Subject Linked</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder="Set note title..."
                  value={editTitle}
                  onChange={(e) => {
                    setEditTitle(e.target.value);
                    onUpdateNote(selectedNoteId, e.target.value, editContent, editSubjectId || undefined);
                  }}
                  className="flex-1 font-bold text-sm text-neutral-800 dark:text-neutral-100 bg-transparent border-b border-transparent focus:border-neutral-300 focus:outline-none px-1"
                />
              </div>

              {/* Action buttons (Delete note) */}
              <div className="flex items-center gap-2">
                {/* Tab switch for mobile view screens */}
                <div className="flex border rounded-lg overflow-hidden sm:hidden text-neutral-400 text-[10px]" id="screen-tabs-toggle">
                  <button
                    onClick={() => setActiveTab('editor')}
                    className={`px-2.5 py-1 ${activeTab === 'editor' ? 'bg-neutral-100 text-violet-600 dark:bg-neutral-850 font-bold' : ''}`}
                  >
                    Editor
                  </button>
                  <button
                    onClick={() => setActiveTab('preview')}
                    className={`px-2.5 py-1 ${activeTab === 'preview' ? 'bg-neutral-100 text-violet-600 dark:bg-neutral-850 font-bold' : ''}`}
                  >
                    Preview
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (confirm(`Are you sure you want to permanently delete note: "${activeNote.title}"?`)) {
                      onDeleteNote(activeNote.id);
                      setSelectedNoteId(notes.find(n => n.id !== activeNote.id)?.id || null);
                    }
                  }}
                  className="p-1.5 px-2.5 rounded-lg text-xs font-semibold text-neutral-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 flex items-center gap-1 transition"
                  title="Delete Note"
                  id="delete-note-workspace-btn"
                >
                  <LucideIcon name="Trash2" size={12} /> Delete Note
                </button>
              </div>
            </div>

            {/* Split Screen Editor + Previewer (Desktop default view) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 items-stretch min-h-[340px]">
              {/* Writer Panel */}
              <div className={`flex flex-col space-y-1.5 h-full ${activeTab === 'editor' ? 'block' : 'hidden sm:flex'}`}>
                <span className="text-[10px] font-bold tracking-widest text-neutral-400 uppercase flex items-center gap-1 select-none">
                  <LucideIcon name="Edit3" size={10} /> Markdown Editor workspace
                </span>
                <textarea
                  value={editContent}
                  onChange={(e) => {
                    setEditContent(e.target.value);
                    onUpdateNote(selectedNoteId, editTitle, e.target.value, editSubjectId || undefined);
                  }}
                  className="w-full flex-1 p-3.5 border border-neutral-150 dark:border-neutral-800 rounded-2xl bg-neutral-50/20 dark:bg-neutral-900/40 text-xs font-mono select-text leading-relaxed focus:outline-none focus:ring-1 focus:ring-violet-500 resize-none h-full"
                  placeholder="# Welcome! Write markdown formatting.
- Bold words using **bold** matches.
- Use lists by preceding with dashes.
- Build checkers using - [ ] indicators."
                />
              </div>

              {/* Previewer Render Panel */}
              <div className={`flex flex-col space-y-1.5 h-full ${activeTab === 'preview' ? 'block' : 'hidden sm:flex'}`}>
                <span className="text-[10px] font-bold tracking-widest text-neutral-400 uppercase flex items-center gap-1 select-none">
                  <LucideIcon name="Eye" size={10} /> High Fidelity Live Preview
                </span>
                <div className="w-full flex-1 p-4 border border-neutral-150 dark:border-neutral-800 rounded-2xl bg-transparent text-xs overflow-y-auto max-h-[380px] h-full" id="live-rendered-preview">
                  {parseMarkdownToTSX(editContent)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-24 text-center space-y-2 flex-1 flex flex-col justify-center">
            <div className="w-12 h-12 rounded-full bg-neutral-50 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-300">
              <LucideIcon name="FileText" size={20} />
            </div>
            <p className="text-xs font-medium text-neutral-400">Assemble quick revision guides or class notes</p>
            <p className="text-[10px] text-neutral-400">Click &quot;New Notes&quot; or select one to load your editor</p>
          </div>
        )}
      </div>
    </div>
  );
};
