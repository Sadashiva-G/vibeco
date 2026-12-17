import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '0.0.0.0';

const { app, sseBroker } = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`NoteNest API listening on http://${HOST}:${PORT}`);
  console.log(`SSE Live Sync stream ready at http://${HOST}:${PORT}/events`);
});

function shutdown() {
  sseBroker.closeAll();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
