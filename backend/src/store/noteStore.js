import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { sortNotes } from '../utils/validation.js';

const DEFAULT_SEED_NOTES = [
  {
    id: 'seed-welcome-notenest',
    title: 'Welcome to NoteNest',
    content: `# Your Live Markdown Workspace

Organize thoughts, daily routines, and project plans with **real-time multi-tab sync**.

- Pin important notes to keep them at the top
- Switch between **Edit** and **Preview** modes
- Click any tag chip below to filter instantly
- Download individual notes or your entire board as **PDF** or **.md**`,
    tags: ['welcome', 'guide', 'markdown'],
    colour: 'plum',
    pinned: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 'seed-daily-routine',
    title: 'Morning Focus Routine',
    content: `## Start Strong

- 07:00 Hydrate & stretch for 10 mins
- 07:20 Review top **3 priorities** for today
- 08:00 Deep work block *(no notifications)*`,
    tags: ['routine', 'wellness'],
    colour: 'amber',
    pinned: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
  },
  {
    id: 'seed-groceries',
    title: 'Weekend Groceries',
    content: `# Groceries

- Fresh milk
- Sourdough bread
- Avocados & spinach
- Ground coffee beans
- Dark chocolate`,
    tags: ['shopping', 'home'],
    colour: 'teal',
    pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: 'seed-sprint-notes',
    title: 'API & Live Sync Checklist',
    content: `### Engineering Milestones

- \`POST /notes\` validates non-empty titles
- \`PUT /notes/:id\` handles missing IDs cleanly with **404**
- \`DELETE /notes/:id\` prevents silent double-deletes
- Server-Sent Events push updates across open tabs in real time`,
    tags: ['work', 'engineering'],
    colour: 'sky',
    pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 'seed-reading-list',
    title: 'Book Quotes & Ideas',
    content: `> "Simplicity is about subtracting the obvious and adding the meaningful."

*Next up:* Designing Data-Intensive Applications — Chapter 5.`,
    tags: ['ideas', 'reading'],
    colour: 'sage',
    pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
  },
  {
    id: 'seed-quick-reminder',
    title: 'Design Review at 4 PM',
    content: `Share updated masonry card colour swatches and test mobile drawer spacing.`,
    tags: ['work', 'design'],
    colour: 'coral',
    pinned: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
];

export class NoteStore {
  constructor(filePath, { seedIfMissing = true } = {}) {
    this.filePath = filePath;
    this.seedIfMissing = seedIfMissing;
    this.notes = [];
    this._init();
  }

  _init() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.notes = parsed;
          return;
        }
      } catch {
        // If corrupted, back up and start fresh
        const backupPath = `${this.filePath}.corrupt.${Date.now()}.bak`;
        try {
          fs.copyFileSync(this.filePath, backupPath);
        } catch {
          // ignore backup error
        }
      }
    }

    this.notes = this.seedIfMissing
      ? DEFAULT_SEED_NOTES.map((note) => ({ ...note, tags: [...note.tags] }))
      : [];
    this._persist();
  }

  _persist() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(this.notes, null, 2), 'utf-8');
    fs.renameSync(tempPath, this.filePath);
  }

  list({ q, tag } = {}) {
    let items = sortNotes(this.notes);

    if (typeof q === 'string' && q.trim().length > 0) {
      const needle = q.trim().toLowerCase();
      items = items.filter((note) => {
        const inTitle = note.title.toLowerCase().includes(needle);
        const inContent = (note.content || '').toLowerCase().includes(needle);
        const inTags = (note.tags || []).some((t) => t.toLowerCase().includes(needle));
        return inTitle || inContent || inTags;
      });
    }

    if (typeof tag === 'string' && tag.trim().length > 0) {
      const targetTag = tag.trim().toLowerCase();
      items = items.filter((note) =>
        (note.tags || []).some((t) => t.toLowerCase() === targetTag)
      );
    }

    return items;
  }

  getById(id) {
    return this.notes.find((n) => n.id === id) || null;
  }

  create({ title, content, tags, colour, pinned }) {
    const now = new Date().toISOString();
    const note = {
      id: crypto.randomUUID(),
      title,
      content,
      tags,
      colour,
      pinned,
      createdAt: now,
      updatedAt: now,
    };
    this.notes.push(note);
    this._persist();
    return note;
  }

  update(id, updates) {
    const index = this.notes.findIndex((n) => n.id === id);
    if (index === -1) {
      return null;
    }

    const existing = this.notes[index];
    const updated = {
      ...existing,
      ...updates,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.notes[index] = updated;
    this._persist();
    return updated;
  }

  delete(id) {
    const index = this.notes.findIndex((n) => n.id === id);
    if (index === -1) {
      return null;
    }
    const [removed] = this.notes.splice(index, 1);
    this._persist();
    return removed;
  }
}
