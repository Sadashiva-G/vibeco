export const ALLOWED_COLOURS = [
  'sand',
  'amber',
  'teal',
  'plum',
  'coral',
  'sage',
  'sky',
];

export const DEFAULT_COLOUR = 'sand';

/**
 * Normalize tags from an array of strings or comma-separated string
 * into an array of unique, trimmed, non-empty strings (max 15 tags).
 */
export function normalizeTags(rawTags) {
  if (rawTags === undefined || rawTags === null) {
    return [];
  }

  let list;
  if (Array.isArray(rawTags)) {
    list = rawTags;
  } else if (typeof rawTags === 'string') {
    list = rawTags.split(',');
  } else {
    return null;
  }

  const seen = new Set();
  const result = [];
  for (const item of list) {
    if (typeof item !== 'string') {
      return null;
    }
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed.slice(0, 32));
    }
    if (result.length >= 15) break;
  }
  return result;
}

/**
 * Validate payload for POST /notes.
 */
export function validateCreateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a valid JSON object.' };
  }

  if (typeof body.title !== 'string' || body.title.trim().length === 0) {
    return { error: 'Note title is required and cannot be empty.' };
  }

  const title = body.title.trim();
  if (title.length > 200) {
    return { error: 'Note title must be 200 characters or fewer.' };
  }

  let content = '';
  if (body.content !== undefined && body.content !== null) {
    if (typeof body.content !== 'string') {
      return { error: 'Note content must be a string.' };
    }
    content = body.content;
  }

  const tags = normalizeTags(body.tags);
  if (tags === null) {
    return { error: 'Tags must be an array of strings or comma-separated text.' };
  }

  let colour = DEFAULT_COLOUR;
  if (body.colour !== undefined && body.colour !== null && body.colour !== '') {
    if (typeof body.colour !== 'string') {
      return { error: 'Colour must be a string.' };
    }
    const normalizedColour = body.colour.trim().toLowerCase();
    if (!ALLOWED_COLOURS.includes(normalizedColour)) {
      return {
        error: `Invalid colour "${body.colour}". Allowed colours: ${ALLOWED_COLOURS.join(', ')}.`,
      };
    }
    colour = normalizedColour;
  }

  let pinned = false;
  if (body.pinned !== undefined) {
    if (typeof body.pinned !== 'boolean') {
      return { error: 'Pinned status must be a boolean (true or false).' };
    }
    pinned = body.pinned;
  }

  return {
    data: {
      title,
      content,
      tags,
      colour,
      pinned,
    },
  };
}

/**
 * Validate payload for PUT /notes/:id.
 */
export function validateUpdateNote(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a valid JSON object.' };
  }

  const updates = {};

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      return { error: 'Note title cannot be empty.' };
    }
    const title = body.title.trim();
    if (title.length > 200) {
      return { error: 'Note title must be 200 characters or fewer.' };
    }
    updates.title = title;
  }

  if (body.content !== undefined) {
    if (typeof body.content !== 'string') {
      return { error: 'Note content must be a string.' };
    }
    updates.content = body.content;
  }

  if (body.tags !== undefined) {
    const tags = normalizeTags(body.tags);
    if (tags === null) {
      return { error: 'Tags must be an array of strings or comma-separated text.' };
    }
    updates.tags = tags;
  }

  if (body.colour !== undefined) {
    if (typeof body.colour !== 'string') {
      return { error: 'Colour must be a string.' };
    }
    const normalizedColour = body.colour.trim().toLowerCase();
    if (!ALLOWED_COLOURS.includes(normalizedColour)) {
      return {
        error: `Invalid colour "${body.colour}". Allowed colours: ${ALLOWED_COLOURS.join(', ')}.`,
      };
    }
    updates.colour = normalizedColour;
  }

  if (body.pinned !== undefined) {
    if (typeof body.pinned !== 'boolean') {
      return { error: 'Pinned status must be a boolean (true or false).' };
    }
    updates.pinned = body.pinned;
  }

  if (Object.keys(updates).length === 0) {
    return { error: 'At least one field (title, content, tags, colour, or pinned) must be provided to update.' };
  }

  return { data: updates };
}

/**
 * Sort notes with pinned items at the top, then newest createdAt first.
 */
export function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
