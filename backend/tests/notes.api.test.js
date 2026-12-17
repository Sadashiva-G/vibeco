import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createApp } from '../src/app.js';

function startTestServer(dataFilePath, seedIfMissing = false) {
  const { app, store, sseBroker } = createApp({
    dataFilePath,
    seedIfMissing,
    frontendDistPath: null,
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        store,
        sseBroker,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

function stopTestServer({ server, sseBroker }) {
  sseBroker.closeAll();
  return new Promise((resolve) => server.close(resolve));
}

function openSseClient(baseUrl) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${baseUrl}/events`, (res) => {
      const events = [];
      let buffer = '';

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        buffer += chunk;
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          if (!frame.trim() || frame.startsWith(':')) continue;
          let eventName = 'message';
          let dataStr = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataStr += line.slice(5).trim();
            }
          }
          if (dataStr) {
            events.push({ event: eventName, data: JSON.parse(dataStr) });
          }
        }
      });

      resolve({
        events,
        close: () => req.destroy(),
      });
    });
    req.on('error', reject);
  });
}

async function waitFor(predicate, timeoutMs = 2000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error('Timed out waiting for condition');
}

describe('NoteNest Express API & Live Sync', () => {
  let tempDir;
  let dataFile;
  let ctx;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'notenest-test-'));
    dataFile = path.join(tempDir, 'notes.json');
    ctx = await startTestServer(dataFile, false);
  });

  afterEach(async () => {
    await stopTestServer(ctx);
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates, lists, updates, and deletes notes with pinned sorting', async () => {
    const res1 = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'First Note',
        content: '# Hello\n- item 1',
        tags: ['work', 'Work', 'notes'],
        colour: 'teal',
        pinned: false,
      }),
    });
    assert.equal(res1.status, 201);
    const body1 = await res1.json();
    assert.equal(body1.note.title, 'First Note');
    assert.deepEqual(body1.note.tags, ['work', 'notes']);
    assert.equal(body1.note.colour, 'teal');
    assert.equal(body1.note.pinned, false);
    assert.ok(body1.note.createdAt);

    // Create a pinned note
    const res2 = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Important Pinned Note',
        content: 'Stay on top',
        tags: ['urgent'],
        colour: 'amber',
        pinned: true,
      }),
    });
    assert.equal(res2.status, 201);

    // GET /notes should put pinned note first
    const listRes = await fetch(`${ctx.baseUrl}/notes`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.notes.length, 2);
    assert.equal(listBody.notes[0].title, 'Important Pinned Note');
    assert.equal(listBody.notes[1].title, 'First Note');

    // Update first note
    const putRes = await fetch(`${ctx.baseUrl}/notes/${body1.note.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Note', pinned: true }),
    });
    assert.equal(putRes.status, 200);
    const putBody = await putRes.json();
    assert.equal(putBody.note.title, 'Updated Note');
    assert.equal(putBody.note.pinned, true);

    // Delete first note
    const delRes = await fetch(`${ctx.baseUrl}/notes/${body1.note.id}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);

    // Delete same note a second time -> 404 clear error
    const delAgainRes = await fetch(`${ctx.baseUrl}/notes/${body1.note.id}`, {
      method: 'DELETE',
    });
    assert.equal(delAgainRes.status, 404);
    const delAgainBody = await delAgainRes.json();
    assert.match(delAgainBody.error, /already been deleted|no note exists/i);
  });

  it('returns clear 400 and 404 errors for empty title, invalid colour, and non-existent IDs', async () => {
    // POST with empty title
    const emptyRes = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ', content: 'body' }),
    });
    assert.equal(emptyRes.status, 400);
    const emptyBody = await emptyRes.json();
    assert.match(emptyBody.error, /title/i);

    // POST with missing title
    const missingRes = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'no title' }),
    });
    assert.equal(missingRes.status, 400);

    // POST with invalid colour
    const colourRes = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Valid', colour: 'neon-pink' }),
    });
    assert.equal(colourRes.status, 400);
    const colourBody = await colourRes.json();
    assert.match(colourBody.error, /Invalid colour/i);

    // PUT non-existent ID
    const putMissing = await fetch(`${ctx.baseUrl}/notes/does-not-exist-123`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'New Title' }),
    });
    assert.equal(putMissing.status, 404);
    const putMissingBody = await putMissing.json();
    assert.match(putMissingBody.error, /no note exists/i);
  });

  it('persists notes to disk across server restarts', async () => {
    const createRes = await fetch(`${ctx.baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Persistent Note',
        content: 'Should survive restart',
        tags: ['persist'],
        colour: 'plum',
        pinned: true,
      }),
    });
    assert.equal(createRes.status, 201);

    await stopTestServer(ctx);
    ctx = await startTestServer(dataFile, false);

    const listRes = await fetch(`${ctx.baseUrl}/notes`);
    const listBody = await listRes.json();
    assert.equal(listBody.notes.length, 1);
    assert.equal(listBody.notes[0].title, 'Persistent Note');
  });

  it('broadcasts create, update, and delete events live to multiple SSE tabs', async () => {
    const clientA = await openSseClient(ctx.baseUrl);
    const clientB = await openSseClient(ctx.baseUrl);

    try {
      await waitFor(
        () =>
          clientA.events.some((e) => e.event === 'connected') &&
          clientB.events.some((e) => e.event === 'connected')
      );

      // Create
      const createRes = await fetch(`${ctx.baseUrl}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Buy milk',
          content: '- Whole milk',
          tags: ['groceries'],
          colour: 'sage',
        }),
      });
      const { note } = await createRes.json();

      await waitFor(
        () =>
          clientA.events.some((e) => e.event === 'note:created') &&
          clientB.events.some((e) => e.event === 'note:created')
      );

      // Update
      await fetch(`${ctx.baseUrl}/notes/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: true }),
      });

      await waitFor(
        () =>
          clientA.events.some((e) => e.event === 'note:updated') &&
          clientB.events.some((e) => e.event === 'note:updated')
      );

      // Delete
      await fetch(`${ctx.baseUrl}/notes/${note.id}`, { method: 'DELETE' });

      await waitFor(
        () =>
          clientA.events.some((e) => e.event === 'note:deleted') &&
          clientB.events.some((e) => e.event === 'note:deleted')
      );

      const createdB = clientB.events.find((e) => e.event === 'note:created');
      const updatedB = clientB.events.find((e) => e.event === 'note:updated');
      const deletedB = clientB.events.find((e) => e.event === 'note:deleted');

      assert.equal(createdB.data.note.title, 'Buy milk');
      assert.equal(updatedB.data.note.pinned, true);
      assert.equal(deletedB.data.id, note.id);
    } finally {
      clientA.close();
      clientB.close();
    }
  });
});
