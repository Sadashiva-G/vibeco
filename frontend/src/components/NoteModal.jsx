import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bold,
  Check,
  Code,
  Edit3,
  Eye,
  FileDown,
  FileText,
  Heading1,
  Heading2,
  Italic,
  List,
  Pin,
  Plus,
  Quote,
  Trash2,
  X,
} from 'lucide-react';
import { NOTE_COLOURS, getColourTheme } from '../constants/colours.js';
import { renderSafeMarkdown } from '../utils/markdown.js';

export function NoteModal({
  isOpen,
  note,
  onClose,
  onSave,
  onDelete,
  onExportMarkdown,
  onExportPdf,
}) {
  const isEditing = Boolean(note?.id);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [colour, setColour] = useState('sand');
  const [pinned, setPinned] = useState(false);
  const [mode, setMode] = useState('edit'); // 'edit' | 'preview'
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const titleInputRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(note?.title || '');
    setContent(note?.content || '');
    setTags(Array.isArray(note?.tags) ? [...note.tags] : []);
    setTagInput('');
    setColour(note?.colour || 'sand');
    setPinned(Boolean(note?.pinned));
    setMode('edit');
    setErrorMsg('');
    setSaving(false);

    const timer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen, note]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const theme = getColourTheme(colour);
  const previewHtml = useMemo(() => renderSafeMarkdown(content), [content]);

  if (!isOpen) return null;

  const appendTag = (raw) => {
    const pieces = String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return tags;

    const existingLower = new Set(tags.map((t) => t.toLowerCase()));
    const next = [...tags];
    for (const p of pieces) {
      if (!existingLower.has(p.toLowerCase()) && next.length < 15) {
        existingLower.add(p.toLowerCase());
        next.push(p.slice(0, 32));
      }
    }
    setTags(next);
    setTagInput('');
    return next;
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      appendTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const applyMarkdownFormat = (prefix, suffix = '', placeholder = 'text') => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end);
    const insertion = `${prefix}${selected || placeholder}${suffix}`;
    const updated = content.slice(0, start) + insertion + content.slice(end);
    setContent(updated);

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + (selected || placeholder).length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const applyLinePrefix = (prefix) => {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart ?? content.length;
    const lineStart = content.lastIndexOf('\n', start - 1) + 1;
    const updated =
      content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(updated);

    requestAnimationFrame(() => {
      el.focus();
      const pos = start + prefix.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg('Title is required and cannot be empty.');
      titleInputRef.current?.focus();
      return;
    }

    const finalTags = tagInput.trim() ? appendTag(tagInput) : tags;

    setSaving(true);
    try {
      await onSave({
        id: note?.id,
        title: trimmedTitle,
        content,
        tags: finalTags,
        colour,
        pinned,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save note. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="nn-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nn-modal-title"
    >
      <div
        className="nn-modal"
        style={{
          '--modal-bg': theme.bg,
          '--modal-border': theme.border,
          '--modal-accent': theme.accent,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nn-modal-header">
          <div className="nn-modal-heading">
            <span
              className="nn-modal-dot"
              style={{ backgroundColor: theme.swatch }}
            />
            <h2 id="nn-modal-title">
              {isEditing ? 'Edit Note' : 'Create New Note'}
            </h2>
          </div>

          <div className="nn-modal-top-actions">
            <button
              type="button"
              className={`nn-pin-pill ${pinned ? 'is-pinned' : ''}`}
              onClick={() => setPinned((p) => !p)}
              aria-pressed={pinned}
            >
              <Pin size={14} />
              <span>{pinned ? 'Pinned' : 'Pin to top'}</span>
            </button>

            <button
              type="button"
              className="nn-close-btn"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form className="nn-modal-form" onSubmit={handleSubmit} noValidate>
          {errorMsg && (
            <div className="nn-error-banner" role="alert">
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="nn-field">
            <label htmlFor="nn-note-title" className="nn-label">
              Title <span className="nn-required">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="nn-note-title"
              type="text"
              className={`nn-input ${errorMsg && !title.trim() ? 'is-invalid' : ''}`}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Give your note a clear title..."
              maxLength={200}
            />
          </div>

          <div className="nn-field">
            <div className="nn-editor-header">
              <span className="nn-label">Content (Markdown supported)</span>

              <div
                className="nn-mode-switch"
                role="tablist"
                aria-label="Editor view mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'edit'}
                  className={`nn-mode-btn ${mode === 'edit' ? 'is-active' : ''}`}
                  onClick={() => setMode('edit')}
                >
                  <Edit3 size={13} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'preview'}
                  className={`nn-mode-btn ${mode === 'preview' ? 'is-active' : ''}`}
                  onClick={() => setMode('preview')}
                >
                  <Eye size={13} />
                  <span>Preview</span>
                </button>
              </div>
            </div>

            {mode === 'edit' ? (
              <div className="nn-editor-box">
                <div className="nn-md-toolbar" aria-label="Markdown formatting">
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyLinePrefix('# ')}
                    title="Heading 1"
                  >
                    <Heading1 size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyLinePrefix('## ')}
                    title="Heading 2"
                  >
                    <Heading2 size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyMarkdownFormat('**', '**', 'bold')}
                    title="Bold"
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyMarkdownFormat('*', '*', 'italic')}
                    title="Italic"
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyLinePrefix('- ')}
                    title="Bullet item"
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyMarkdownFormat('`', '`', 'code')}
                    title="Inline code"
                  >
                    <Code size={14} />
                  </button>
                  <button
                    type="button"
                    className="nn-md-tool"
                    onClick={() => applyLinePrefix('> ')}
                    title="Blockquote"
                  >
                    <Quote size={14} />
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  className="nn-textarea"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                  placeholder={
                    '# Groceries\n- milk\n- sourdough bread\n\nUse **bold**, *italic*, headings, and bullet lists.'
                  }
                />
              </div>
            ) : (
              <div className="nn-preview-pane nn-markdown">
                {previewHtml ? (
                  <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                ) : (
                  <p className="nn-preview-empty">
                    Nothing to preview yet. Switch to Edit to write Markdown.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="nn-modal-row">
            <div className="nn-field nn-field-grow">
              <label htmlFor="nn-tag-input" className="nn-label">
                Tags
              </label>
              <div className="nn-tag-editor">
                {tags.map((tag) => (
                  <span key={tag} className="nn-tag-pill">
                    #{tag}
                    <button
                      type="button"
                      className="nn-tag-remove"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <div className="nn-tag-input-wrap">
                  <input
                    id="nn-tag-input"
                    type="text"
                    className="nn-tag-input"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder="Add tag & press Enter"
                    maxLength={32}
                  />
                  {tagInput.trim() && (
                    <button
                      type="button"
                      className="nn-tag-add-btn"
                      onClick={() => appendTag(tagInput)}
                      aria-label="Add tag"
                    >
                      <Plus size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="nn-field">
              <span className="nn-label">Card Colour</span>
              <div className="nn-colour-picker" role="radiogroup" aria-label="Card colour">
                {NOTE_COLOURS.map((c) => {
                  const selected = colour === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`nn-swatch-btn ${selected ? 'is-selected' : ''}`}
                      style={{ backgroundColor: c.swatch }}
                      onClick={() => setColour(c.id)}
                      title={c.label}
                      aria-label={c.label}
                    >
                      {selected && <Check size={13} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="nn-modal-footer">
            <div className="nn-modal-footer-left">
              {isEditing && (
                <>
                  <button
                    type="button"
                    className="nn-btn nn-btn-ghost nn-btn-sm"
                    onClick={() =>
                      onExportMarkdown({
                        ...note,
                        title: title.trim() || note.title,
                        content,
                        tags,
                        colour,
                        pinned,
                      })
                    }
                    title="Download note as Markdown"
                  >
                    <FileText size={14} />
                    <span>.md</span>
                  </button>
                  <button
                    type="button"
                    className="nn-btn nn-btn-ghost nn-btn-sm"
                    onClick={() =>
                      onExportPdf({
                        ...note,
                        title: title.trim() || note.title,
                        content,
                        tags,
                        colour,
                        pinned,
                      })
                    }
                    title="Download note as PDF"
                  >
                    <FileDown size={14} />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    className="nn-btn nn-btn-danger-ghost nn-btn-sm"
                    onClick={() => onDelete(note)}
                    title="Delete this note"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </>
              )}
            </div>

            <div className="nn-modal-footer-right">
              <button
                type="button"
                className="nn-btn nn-btn-secondary"
                onClick={onClose}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="nn-btn nn-btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : isEditing
                  ? 'Save Changes'
                  : 'Create Note'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
