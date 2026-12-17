/**
 * Server-Sent Events (SSE) broker for real-time multi-tab synchronization.
 */
export class SseBroker {
  constructor() {
    this.clients = new Set();
    this.heartbeatTimer = setInterval(() => {
      for (const res of this.clients) {
        try {
          res.write(`: keepalive ${Date.now()}\n\n`);
        } catch {
          this.clients.delete(res);
        }
      }
    }, 25000);

    // Allow process/tests to exit naturally without hanging on the interval
    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  subscribe(req, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    this.clients.add(res);

    const welcomePayload = JSON.stringify({
      clientCount: this.clients.size,
      timestamp: new Date().toISOString(),
    });
    res.write(`event: connected\ndata: ${welcomePayload}\n\n`);

    req.on('close', () => {
      this.clients.delete(res);
    });
  }

  broadcast(eventName, data) {
    const serialized = JSON.stringify(data);
    const frame = `event: ${eventName}\ndata: ${serialized}\n\n`;
    for (const res of this.clients) {
      try {
        res.write(frame);
      } catch {
        this.clients.delete(res);
      }
    }
  }

  getClientCount() {
    return this.clients.size;
  }

  closeAll() {
    clearInterval(this.heartbeatTimer);
    for (const res of this.clients) {
      try {
        res.end();
      } catch {
        // Ignore already-closed connections
      }
    }
    this.clients.clear();
  }
}
