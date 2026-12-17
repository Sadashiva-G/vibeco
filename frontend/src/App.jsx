import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Pin, Plus, RefreshCw, StickyNote } from 'lucide-react';
import {
  createNote,
  deleteNote,
  fetchNotes,
  subscribeToLiveSync,
  updateNote,
} from './services/api.js';
import {
  exportAllNotesMarkdown,
  exportNotesPdf,
  exportSingleNoteMarkdown,
} from './utils/exportNotes.js';
import { Header } from './components/Header.jsx';
import { FilterBar } from './components/FilterBar.jsx';
import { NoteCard } from './components/NoteCard.jsx';
import { NoteModal } from './components/NoteModal.jsx';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';

function sortNotes(list) {
  return [...list].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [syncStatus, setSyncStatus] = useState('reconnecting');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [selectedColour, setSelectedColour] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toasts, setToasts] = useState([]);
  const searchInputRef = useRef(null);
  const recentLocalIdsRef = useRef(new Set());

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markLocalMutation = useCallback((id) => {
    if (!id) return;
    recentLocalIdsRef.current.add(id);
    setTimeout(() => {
      recentLocalIdsRef.current.delete(id);
    }, 2000);
  }, []);

  const loadAllNotes = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchNotes();
      setNotes(sortNotes(data));
    } catch (err) {
      setLoadError(
        err.message || 'Could not connect to the NoteNest Express server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllNotes();
  }, [loadAllNotes]);

  // Live Sync subscription across open browser tabs
  useEffect(() => {
    const unsubscribe = subscribeToLiveSync({
      onStatusChange: (status) => {
        setSyncStatus(status);
      },
      onCreated: (incoming) => {
        setNotes((prev) => {
          if (prev.some((n) => n.id === incoming.id)) {
            return sortNotes(
              prev.map((n) => (n.id === incoming.id ? incoming : n))
            );
          }
          return sortNotes([incoming, ...prev]);
        });
        if (!recentLocalIdsRef.current.has(incoming.id)) {
          addToast(`Live sync: "${incoming.title}" added`, 'sync');
        }
      },
      onUpdated: (incoming) => {
        setNotes((prev) => {
          const exists = prev.some((n) => n.id === incoming.id);
          const next = exists
            ? prev.map((n) => (n.id === incoming.id ? incoming : n))
            : [incoming, ...prev];
          return sortNotes(next);
        });
        if (!recentLocalIdsRef.current.has(incoming.id)) {
          addToast(`Live sync: "${incoming.title}" updated`, 'sync');
        }
      },
      onDeleted: (deletedId, deletedNote) => {
        setNotes((prev) => prev.filter((n) => n.id !== deletedId));
        if (!recentLocalIdsRef.current.has(deletedId)) {
          const label = deletedNote?.title ? `"${deletedNote.title}"` : 'A note';
          addToast(`Live sync: ${label} deleted`, 'sync');
        }
      },
    });

    return unsubscribe;
  }, [addToast]);

  // Keyboard shortcut: "/" to focus search bar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        !modalOpen &&
        !noteToDelete &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, noteToDelete]);

  // Collect unique tags across all notes
  const allTags = useMemo(() => {
    const map = new Map();
    for (const note of notes) {
      for (const tag of note.tags || []) {
        const key = tag.toLowerCase();
        if (!map.has(key)) {
          map.set(key, tag);
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const pinnedCount = useMemo(
    () => notes.filter((n) => n.pinned).length,
    [notes]
  );

  const filteredNotes = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (onlyPinned && !note.pinned) return false;
      if (selectedColour && note.colour !== selectedColour) return false;
      if (
        selectedTag &&
        !(note.tags || []).some(
          (t) => t.toLowerCase() === selectedTag.toLowerCase()
        )
      ) {
        return false;
      }
      if (needle) {
        const inTitle = note.title.toLowerCase().includes(needle);
        const inContent = (note.content || '').toLowerCase().includes(needle);
        const inTags = (note.tags || []).some((t) =>
          t.toLowerCase().includes(needle)
        );
        if (!inTitle && !inContent && !inTags) return false;
      }
      return true;
    });
  }, [notes, onlyPinned, selectedColour, selectedTag, searchQuery]);

  const pinnedNotes = useMemo(
    () => filteredNotes.filter((n) => n.pinned),
    [filteredNotes]
  );
  const regularNotes = useMemo(
    () => filteredNotes.filter((n) => !n.pinned),
    [filteredNotes]
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedTag || selectedColour || onlyPinned
  );

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedTag('');
    setSelectedColour('');
    setOnlyPinned(false);
  };

  const openCreateModal = () => {
    setEditingNote(null);
    setModalOpen(true);
  };

  const openEditModal = (note) => {
    setEditingNote(note);
    setModalOpen(true);
  };

  const handleSaveNote = async (payload) => {
    if (payload.id) {
      markLocalMutation(payload.id);
      try {
        const updated = await updateNote(payload.id, {
          title: payload.title,
          content: payload.content,
          tags: payload.tags,
          colour: payload.colour,
          pinned: payload.pinned,
        });
        setNotes((prev) =>
          sortNotes(prev.map((n) => (n.id === updated.id ? updated : n)))
        );
        addToast(`Saved "${updated.title}"`);
      } catch (err) {
        if (err.status === 404) {
          setNotes((prev) => prev.filter((n) => n.id !== payload.id));
        }
        throw err;
      }
    } else {
      const created = await createNote({
        title: payload.title,
        content: payload.content,
        tags: payload.tags,
        colour: payload.colour,
        pinned: payload.pinned,
      });
      markLocalMutation(created.id);
      setNotes((prev) => {
        if (prev.some((n) => n.id === created.id)) return prev;
        return sortNotes([created, ...prev]);
      });
      addToast(`Created "${created.title}"`);
    }
  };

  const handleTogglePin = async (note) => {
    markLocalMutation(note.id);
    try {
      const updated = await updateNote(note.id, { pinned: !note.pinned });
      setNotes((prev) =>
        sortNotes(prev.map((n) => (n.id === updated.id ? updated : n)))
      );
      addToast(
        updated.pinned
          ? `Pinned "${updated.title}" to top`
          : `Unpinned "${updated.title}"`
      );
    } catch (err) {
      if (err.status === 404) {
        setNotes((prev) => prev.filter((n) => n.id !== note.id));
      }
      addToast(err.message || 'Could not update pin status.', 'error');
    }
  };

  const handleConfirmDelete = async (note) => {
    setIsDeleting(true);
    markLocalMutation(note.id);
    try {
      await deleteNote(note.id);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      setNoteToDelete(null);
      if (editingNote?.id === note.id) {
        setModalOpen(false);
        setEditingNote(null);
      }
      addToast(`Deleted "${note.title}"`);
    } catch (err) {
      if (err.status === 404) {
        setNotes((prev) => prev.filter((n) => n.id !== note.id));
        setNoteToDelete(null);
      }
      addToast(err.message || 'Could not delete note.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportAllMarkdown = () => {
    const list = filteredNotes.length > 0 ? filteredNotes : notes;
    if (!list.length) return;
    exportAllNotesMarkdown(list);
    addToast(`Downloaded ${list.length} note${list.length === 1 ? '' : 's'} as .md`);
  };

  const handleExportAllPdf = () => {
    const list = filteredNotes.length > 0 ? filteredNotes : notes;
    if (!list.length) return;
    exportNotesPdf(list);
    addToast(`Downloaded ${list.length} note${list.length === 1 ? '' : 's'} as PDF`);
  };

  const handleExportSingleMarkdown = (note) => {
    exportSingleNoteMarkdown(note);
    addToast(`Downloaded "${note.title}.md"`);
  };

  const handleExportSinglePdf = (note) => {
    exportNotesPdf([note]);
    addToast(`Downloaded "${note.title}" as PDF`);
  };

  return (
    <div className="nn-app">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchInputRef={searchInputRef}
        syncStatus={syncStatus}
        totalNotes={notes.length}
        onNewNote={openCreateModal}
        onExportAllMarkdown={handleExportAllMarkdown}
        onExportAllPdf={handleExportAllPdf}
      />

      <main className="nn-main">
        <FilterBar
          totalCount={notes.length}
          pinnedCount={pinnedCount}
          filteredCount={filteredNotes.length}
          allTags={allTags}
          selectedTag={selectedTag}
          onSelectTag={setSelectedTag}
          selectedColour={selectedColour}
          onSelectColour={setSelectedColour}
          onlyPinned={onlyPinned}
          onToggleOnlyPinned={setOnlyPinned}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
        />

        {loading ? (
          <div className="nn-masonry" aria-label="Loading notes">
            {[180, 240, 150, 210, 170, 220].map((height, i) => (
              <div
                key={i}
                className="nn-skeleton-card"
                style={{ height: `${height}px` }}
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="nn-state-card is-error" role="alert">
            <AlertCircle size={32} />
            <h2>Unable to load notes</h2>
            <p>{loadError}</p>
            <button
              type="button"
              className="nn-btn nn-btn-primary"
              onClick={loadAllNotes}
            >
              <RefreshCw size={15} />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="nn-state-card">
            <div className="nn-empty-icon">
              <StickyNote size={30} />
            </div>
            <h2>
              {hasActiveFilters ? 'No matching notes found' : 'Your NoteNest is empty'}
            </h2>
            <p>
              {hasActiveFilters
                ? 'Try clearing your search query, tag chip, or colour filter.'
                : 'Capture your first idea, checklist, or markdown note. Changes sync live across tabs.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="nn-btn nn-btn-secondary"
                onClick={clearFilters}
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                className="nn-btn nn-btn-primary"
                onClick={openCreateModal}
              >
                <Plus size={16} />
                <span>Create Your First Note</span>
              </button>
            )}
          </div>
        ) : (
          <div className="nn-board">
            {pinnedNotes.length > 0 && (
              <section className="nn-section" aria-label="Pinned notes">
                <div className="nn-section-header">
                  <Pin size={14} />
                  <h2>Pinned</h2>
                  <span className="nn-section-count">{pinnedNotes.length}</span>
                </div>
                <div className="nn-masonry">
                  {pinnedNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      selectedTag={selectedTag}
                      onSelectTag={setSelectedTag}
                      onEdit={openEditModal}
                      onTogglePin={handleTogglePin}
                      onDelete={setNoteToDelete}
                      onExportMarkdown={handleExportSingleMarkdown}
                      onExportPdf={handleExportSinglePdf}
                    />
                  ))}
                </div>
              </section>
            )}

            {regularNotes.length > 0 && (
              <section className="nn-section" aria-label="Other notes">
                {pinnedNotes.length > 0 && (
                  <div className="nn-section-header">
                    <h2>Notes</h2>
                    <span className="nn-section-count">
                      {regularNotes.length}
                    </span>
                  </div>
                )}
                <div className="nn-masonry">
                  {regularNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      selectedTag={selectedTag}
                      onSelectTag={setSelectedTag}
                      onEdit={openEditModal}
                      onTogglePin={handleTogglePin}
                      onDelete={setNoteToDelete}
                      onExportMarkdown={handleExportSingleMarkdown}
                      onExportPdf={handleExportSinglePdf}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <NoteModal
        isOpen={modalOpen}
        note={editingNote}
        onClose={() => {
          setModalOpen(false);
          setEditingNote(null);
        }}
        onSave={handleSaveNote}
        onDelete={(note) => setNoteToDelete(note)}
        onExportMarkdown={handleExportSingleMarkdown}
        onExportPdf={handleExportSinglePdf}
      />

      <DeleteConfirmModal
        note={noteToDelete}
        isDeleting={isDeleting}
        onCancel={() => setNoteToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
