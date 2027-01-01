/**
 * Reliable client-disconnect detector for Node.js SSE / streaming POST responses.
 *
 * In Node.js 16+, `req.on('close')` fires as soon as the request body finishes
 * being read (e.g. after `express.json()` parses a POST body) — NOT when the
 * client disconnects. Listen to `res.on('close')` guarded by completion flags
 * plus `req.on('aborted')` so normal responses never self-abort while Stop and
 * abrupt socket disconnects still cancel upstream AI calls promptly.
 */
export function createStreamAbortGuard(req, res, onAbort) {
  const controller = new AbortController();
  let completed = false;

  const triggerAbort = () => {
    if (completed || res.writableEnded || res.writableFinished) return;
    if (onAbort) {
      try { onAbort(); } catch {}
    }
    if (!controller.signal.aborted) {
      controller.abort();
    }
  };

  const onResClose = () => {
    if (!completed && !res.writableEnded && !res.writableFinished) {
      triggerAbort();
    }
  };

  const onReqAborted = () => triggerAbort();

  res.on('close', onResClose);
  req.on('aborted', onReqAborted);

  return {
    controller,
    signal: controller.signal,
    markComplete() {
      if (completed) return;
      completed = true;
      res.removeListener('close', onResClose);
      req.removeListener('aborted', onReqAborted);
    },
  };
}
