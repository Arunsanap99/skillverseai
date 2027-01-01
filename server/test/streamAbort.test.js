import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createStreamAbortGuard } from '../src/utils/streamAbort.js';

function startSseServer(delayMs = 80) {
  const events = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const record = { aborted: false, completed: false, body: Buffer.concat(chunks).toString() };
      events.push(record);

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.flushHeaders();

      const guard = createStreamAbortGuard(req, res, () => {
        record.aborted = true;
      });

      try {
        res.write('data: {"step":1}\n\n');
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        if (guard.signal.aborted) {
          record.aborted = true;
          return;
        }
        res.write('data: {"step":2}\n\n');
        record.completed = true;
      } finally {
        guard.markComplete();
        if (!res.writableEnded) res.end();
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port, events });
    });
  });
}

describe('createStreamAbortGuard (real HTTP POST SSE lifecycle)', () => {
  it('does NOT abort on normal POST body completion and finishes cleanly', async () => {
    const { server, port, events } = await startSseServer(60);
    try {
      const res = await fetch(`http://127.0.0.1:${port}/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'hello world' }),
      });
      const text = await res.text();
      assert.equal(res.status, 200);
      assert.match(text, /"step":1/);
      assert.match(text, /"step":2/);
      assert.equal(events.length, 1);
      assert.equal(events[0].completed, true);
      assert.equal(events[0].aborted, false);
    } finally {
      server.close();
    }
  });

  it('aborts promptly when client triggers Stop (AbortController)', async () => {
    const { server, port, events } = await startSseServer(400);
    const ac = new AbortController();
    try {
      const res = await fetch(`http://127.0.0.1:${port}/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'stop me' }),
        signal: ac.signal,
      });
      const reader = res.body.getReader();
      const first = await reader.read();
      assert.match(new TextDecoder().decode(first.value), /"step":1/);
      ac.abort();
      await reader.cancel().catch(() => {});
      await new Promise((r) => setTimeout(r, 150));
      assert.equal(events.length, 1);
      assert.equal(events[0].aborted, true);
      assert.equal(events[0].completed, false);
    } finally {
      server.close();
    }
  });

  it('aborts promptly on unexpected socket disconnect', async () => {
    const { server, port, events } = await startSseServer(400);
    try {
      await new Promise((resolve) => {
        const req = http.request({
          hostname: '127.0.0.1',
          port,
          path: '/stream',
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }, (res) => {
          res.once('data', () => {
            req.destroy();
            resolve();
          });
        });
        req.on('error', () => {});
        req.write(JSON.stringify({ prompt: 'disconnect me' }));
        req.end();
      });
      await new Promise((r) => setTimeout(r, 150));
      assert.equal(events.length, 1);
      assert.equal(events[0].aborted, true);
      assert.equal(events[0].completed, false);
    } finally {
      server.close();
    }
  });
});
