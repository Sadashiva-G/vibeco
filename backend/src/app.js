import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { NoteStore } from './store/noteStore.js';
import { SseBroker } from './realtime/sseBroker.js';
import { createNotesRouter } from './routes/notes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({
  dataFilePath = path.resolve(__dirname, '../data/notes.json'),
  seedIfMissing = true,
  frontendDistPath = path.resolve(__dirname, '../../frontend/dist'),
} = {}) {
  const app = express();
  const store = new NoteStore(dataFilePath, { seedIfMissing });
  const sseBroker = new SseBroker();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Handle malformed JSON request bodies clearly
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({
        error: 'Invalid JSON in request body. Please check your payload format.',
      });
    }
    return next(err);
  });

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'NoteNest API',
      notesCount: store.list().length,
      liveClients: sseBroker.getClientCount(),
      timestamp: new Date().toISOString(),
    });
  });

  // Real-time Server-Sent Events stream (mounted at both /events and /api/events)
  const handleEvents = (req, res) => sseBroker.subscribe(req, res);
  app.get('/events', handleEvents);
  app.get('/api/events', handleEvents);

  // Notes REST API (mounted at both /notes and /api/notes for clean compatibility)
  const notesRouter = createNotesRouter({ store, sseBroker });
  app.use('/notes', notesRouter);
  app.use('/api/notes', notesRouter);

  // Serve built React frontend in production when dist exists
  if (frontendDistPath && fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));
    app.get('*', (req, res, next) => {
      if (
        req.path.startsWith('/notes') ||
        req.path.startsWith('/api') ||
        req.path.startsWith('/events') ||
        req.path === '/health'
      ) {
        return next();
      }
      return res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  }

  // Fallback 404 for unknown API routes
  app.use((req, res) => {
    res.status(404).json({
      error: `Route ${req.method} ${req.originalUrl} was not found.`,
    });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({
      error: 'An unexpected server error occurred. Please try again.',
    });
  });

  return { app, store, sseBroker };
}
