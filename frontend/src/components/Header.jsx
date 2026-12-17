import React from 'react';
import {
  FileDown,
  FileText,
  Plus,
  Search,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

export function Header({
  searchQuery,
  onSearchChange,
  searchInputRef,
  syncStatus,
  totalNotes,
  onNewNote,
  onExportAllMarkdown,
  onExportAllPdf,
}) {
  const isConnected = syncStatus === 'connected';

  return (
    <header className="nn-header">
      <div className="nn-header-inner">
        <div className="nn-brand">
          <div className="nn-logo" aria-hidden="true">
            <Sparkles size={20} strokeWidth={2.2} />
          </div>
          <div>
            <div className="nn-brand-row">
              <h1 className="nn-title">NoteNest</h1>
              <span
                className={`nn-sync-badge ${
                  isConnected ? 'is-connected' : 'is-reconnecting'
                }`}
                title={
                  isConnected
                    ? 'Connected to live server sync — changes appear immediately in all open tabs'
                    : 'Reconnecting to live sync server...'
                }
              >
                <span className="nn-sync-dot" />
                {isConnected ? (
                  <>
                    <Wifi size={12} />
                    <span>Live Sync</span>
                  </>
                ) : (
                  <>
                    <WifiOff size={12} />
                    <span>Reconnecting</span>
                  </>
                )}
              </span>
            </div>
            <p className="nn-subtitle">
              Real-time Markdown notes, colour-coded &amp; synced across tabs
            </p>
          </div>
        </div>

        <div className="nn-search-wrap">
          <Search size={16} className="nn-search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            className="nn-search-input"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, markdown, or tags... (Press /)"
            aria-label="Search notes"
          />
          {searchQuery && (
            <button
              type="button"
              className="nn-search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="nn-header-actions">
          <button
            type="button"
            className="nn-btn nn-btn-ghost"
            onClick={onExportAllMarkdown}
            disabled={totalNotes === 0}
            title="Download all notes as a single Markdown (.md) file"
          >
            <FileText size={16} />
            <span>Export .md</span>
          </button>

          <button
            type="button"
            className="nn-btn nn-btn-ghost"
            onClick={onExportAllPdf}
            disabled={totalNotes === 0}
            title="Download all notes as a formatted PDF"
          >
            <FileDown size={16} />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            className="nn-btn nn-btn-primary"
            onClick={onNewNote}
          >
            <Plus size={17} strokeWidth={2.4} />
            <span>New Note</span>
          </button>
        </div>
      </div>
    </header>
  );
}
