const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export async function fetchNotes() {
  const data = await request('/notes');
  return data.notes || [];
}

export async function createNote(noteData) {
  const data = await request('/notes', {
    method: 'POST',
    body: JSON.stringify(noteData),
  });
  return data.note;
}

export async function updateNote(id, noteData) {
  const data = await request(`/notes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(noteData),
  });
  return data.note;
}

export async function deleteNote(id) {
  return request(`/notes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/**
 * Subscribe to server-sent events for live multi-tab sync.
 */
export function subscribeToLiveSync({
  onStatusChange,
  onCreated,
  onUpdated,
  onDeleted,
}) {
  const source = new EventSource(`${API_BASE}/events`);

  source.addEventListener('open', () => {
    onStatusChange?.('connected');
  });

  source.addEventListener('connected', (event) => {
    try {
      const data = JSON.parse(event.data);
      onStatusChange?.('connected', data);
    } catch {
      onStatusChange?.('connected');
    }
  });

  source.addEventListener('note:created', (event) => {
    try {
      const { note } = JSON.parse(event.data);
      if (note) onCreated?.(note);
    } catch {
      // ignore malformed event
    }
  });

  source.addEventListener('note:updated', (event) => {
    try {
      const { note } = JSON.parse(event.data);
      if (note) onUpdated?.(note);
    } catch {
      // ignore malformed event
    }
  });

  source.addEventListener('note:deleted', (event) => {
    try {
      const { id, note } = JSON.parse(event.data);
      if (id) onDeleted?.(id, note);
    } catch {
      // ignore malformed event
    }
  });

  source.onerror = () => {
    onStatusChange?.('reconnecting');
  };

  return () => {
    source.close();
  };
}
