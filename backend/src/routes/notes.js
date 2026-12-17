import { Router } from 'express';
import { validateCreateNote, validateUpdateNote } from '../utils/validation.js';

export function createNotesRouter({ store, sseBroker }) {
  const router = Router();

  // GET /notes - List all notes (pinned first, newest first), optional ?q= and ?tag=
  router.get('/', (req, res) => {
    const { q, tag } = req.query;
    const notes = store.list({ q, tag });
    res.json({
      notes,
      count: notes.length,
    });
  });

  // GET /notes/:id - Fetch a single note by ID
  router.get('/:id', (req, res) => {
    const { id } = req.params;
    const note = store.getById(id);
    if (!note) {
      return res.status(404).json({
        error: `Note not found. No note exists with ID "${id}".`,
      });
    }
    return res.json({ note });
  });

  // POST /notes - Create a new note
  router.post('/', (req, res) => {
    const { error, data } = validateCreateNote(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const note = store.create(data);
    sseBroker.broadcast('note:created', { note });

    return res.status(201).json({
      note,
      message: 'Note created successfully.',
    });
  });

  // PUT /notes/:id - Update an existing note
  router.put('/:id', (req, res) => {
    const { id } = req.params;
    const existing = store.getById(id);
    if (!existing) {
      return res.status(404).json({
        error: `Cannot update note: no note exists with ID "${id}".`,
      });
    }

    const { error, data } = validateUpdateNote(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const updated = store.update(id, data);
    sseBroker.broadcast('note:updated', { note: updated });

    return res.json({
      note: updated,
      message: 'Note updated successfully.',
    });
  });

  // DELETE /notes/:id - Delete a note
  router.delete('/:id', (req, res) => {
    const { id } = req.params;
    const removed = store.delete(id);
    if (!removed) {
      return res.status(404).json({
        error: `Cannot delete note: no note exists with ID "${id}" (it may have already been deleted).`,
      });
    }

    sseBroker.broadcast('note:deleted', { id: removed.id, note: removed });

    return res.json({
      id: removed.id,
      message: 'Note deleted successfully.',
    });
  });

  return router;
}
