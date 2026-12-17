import React, { useMemo } from 'react';
import { Edit3, FileDown, FileText, Pin, Trash2 } from 'lucide-react';
import { getColourTheme } from '../constants/colours.js';
import { renderSafeMarkdown } from '../utils/markdown.js';

function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function NoteCard({
  note,
  selectedTag,
  onSelectTag,
  onEdit,
  onTogglePin,
  onDelete,
  onExportMarkdown,
  onExportPdf,
}) {
  const theme = getColourTheme(note.colour);
  const safeHtml = useMemo(
    () => renderSafeMarkdown(note.content || ''),
    [note.content]
  );

  const stopAndRun = (e, fn) => {
    e.stopPropagation();
    fn();
  };

  return (
    <article
      className={`nn-card ${note.pinned ? 'is-pinned' : ''}`}
      style={{
        '--card-bg': theme.bg,
        '--card-border': theme.border,
        '--card-accent': theme.accent,
        '--card-chip-bg': theme.chipBg,
      }}
      onClick={() => onEdit(note)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(note);
        }
      }}
      aria-label={`Note: ${note.title}`}
    >
      <div className="nn-card-accent-bar" aria-hidden="true" />

      <div className="nn-card-header">
        <h3 className="nn-card-title">{note.title}</h3>

        <button
          type="button"
          className={`nn-pin-btn ${note.pinned ? 'is-pinned' : ''}`}
          onClick={(e) => stopAndRun(e, () => onTogglePin(note))}
          title={note.pinned ? 'Unpin note' : 'Pin note to top'}
          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          aria-pressed={Boolean(note.pinned)}
        >
          <Pin size={15} />
        </button>
      </div>

      {safeHtml ? (
        <div
          className="nn-card-body nn-markdown"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      ) : (
        <p className="nn-card-empty">No content yet — click to write.</p>
      )}

      {note.tags?.length > 0 && (
        <div className="nn-card-tags">
          {note.tags.map((tag) => {
            const active =
              selectedTag && selectedTag.toLowerCase() === tag.toLowerCase();
            return (
              <button
                key={tag}
                type="button"
                className={`nn-card-tag ${active ? 'is-active' : ''}`}
                onClick={(e) =>
                  stopAndRun(e, () => onSelectTag(active ? '' : tag))
                }
                title={`Filter by #${tag}`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}

      <footer className="nn-card-footer">
        <time className="nn-card-date" dateTime={note.createdAt}>
          {formatShortDate(note.createdAt)}
        </time>

        <div className="nn-card-actions">
          <button
            type="button"
            className="nn-icon-btn"
            onClick={(e) => stopAndRun(e, () => onEdit(note))}
            title="Edit note"
            aria-label={`Edit ${note.title}`}
          >
            <Edit3 size={14} />
          </button>

          <button
            type="button"
            className="nn-icon-btn"
            onClick={(e) => stopAndRun(e, () => onExportMarkdown(note))}
            title="Download as Markdown (.md)"
            aria-label={`Export ${note.title} as Markdown`}
          >
            <FileText size={14} />
          </button>

          <button
            type="button"
            className="nn-icon-btn"
            onClick={(e) => stopAndRun(e, () => onExportPdf(note))}
            title="Download as PDF"
            aria-label={`Export ${note.title} as PDF`}
          >
            <FileDown size={14} />
          </button>

          <button
            type="button"
            className="nn-icon-btn is-danger"
            onClick={(e) => stopAndRun(e, () => onDelete(note))}
            title="Delete note"
            aria-label={`Delete ${note.title}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </footer>
    </article>
  );
}
