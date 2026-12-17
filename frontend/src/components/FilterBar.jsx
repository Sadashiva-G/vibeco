import React from 'react';
import { Filter, Pin, RotateCcw, Tag } from 'lucide-react';
import { NOTE_COLOURS } from '../constants/colours.js';

export function FilterBar({
  totalCount,
  pinnedCount,
  filteredCount,
  allTags,
  selectedTag,
  onSelectTag,
  selectedColour,
  onSelectColour,
  onlyPinned,
  onToggleOnlyPinned,
  hasActiveFilters,
  onClearFilters,
}) {
  return (
    <section className="nn-filter-bar" aria-label="Filter notes">
      <div className="nn-filter-top">
        <div className="nn-view-tabs" role="tablist" aria-label="Note view filter">
          <button
            type="button"
            role="tab"
            aria-selected={!onlyPinned}
            className={`nn-tab-pill ${!onlyPinned ? 'is-active' : ''}`}
            onClick={() => onToggleOnlyPinned(false)}
          >
            <span>All Notes</span>
            <span className="nn-count-pill">{totalCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={onlyPinned}
            className={`nn-tab-pill ${onlyPinned ? 'is-active' : ''}`}
            onClick={() => onToggleOnlyPinned(true)}
          >
            <Pin size={13} />
            <span>Pinned</span>
            <span className="nn-count-pill">{pinnedCount}</span>
          </button>
        </div>

        <div className="nn-colour-filter" aria-label="Filter by colour">
          <span className="nn-filter-label">
            <Filter size={13} />
            <span>Mood:</span>
          </span>
          <div className="nn-colour-dots">
            {NOTE_COLOURS.map((c) => {
              const active = selectedColour === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`nn-colour-dot ${active ? 'is-active' : ''}`}
                  style={{ backgroundColor: c.swatch }}
                  onClick={() => onSelectColour(active ? '' : c.id)}
                  title={`${active ? 'Clear ' : 'Filter by '}${c.label}`}
                  aria-label={`Filter by ${c.label}`}
                  aria-pressed={active}
                />
              );
            })}
          </div>
        </div>
      </div>

      {(allTags.length > 0 || hasActiveFilters) && (
        <div className="nn-tags-row">
          <div className="nn-tag-chips">
            <span className="nn-filter-label">
              <Tag size={13} />
              <span>Tags:</span>
            </span>

            <button
              type="button"
              className={`nn-tag-chip ${selectedTag === '' ? 'is-active' : ''}`}
              onClick={() => onSelectTag('')}
            >
              All
            </button>

            {allTags.map((tag) => {
              const isSelected = selectedTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  className={`nn-tag-chip ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onSelectTag(isSelected ? '' : tag)}
                >
                  #{tag}
                </button>
              );
            })}
          </div>

          <div className="nn-filter-meta">
            {hasActiveFilters && (
              <>
                <span className="nn-showing-text">
                  Showing {filteredCount} of {totalCount}
                </span>
                <button
                  type="button"
                  className="nn-clear-filters-btn"
                  onClick={onClearFilters}
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
