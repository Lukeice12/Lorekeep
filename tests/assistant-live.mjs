// Optional, explicitly requested connectivity check. Uses one Codex request.
// A fixed synthetic question is the only content sent. No campaign is opened.
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { createCampaignServer } from '../server.mjs';
import { createAssistant } from '../lib/assistant.mjs';
import { spawn } from 'node:child_process';
const assistant = createAssistant({
  launch: (...args) => {
    const child = spawn(...args);
    if (!child.stdout) return child; // The login check deliberately ignores all output.
    let buffer = '';
    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        try {
          const event = JSON.parse(line);
          if (event.item?.type === 'error' || event.type === 'error' || event.type === 'turn.failed') {
            const msg = String(event.item?.message || event.message || event.error?.message || '')
              .replace(/https?:\/\/\S+/g, '[url]')
              .replace(/[A-Za-z0-9_=-]{32,}/g, '[redacted]');
            console.warn('Synthetic probe diagnostic', msg.slice(0, 320));
          }
        } catch {}
      }
    });
    return child;
  },
});
// Explicit opt-in for this synthetic test only. Never read or change the real library.
let enabled = false;
const server = await createCampaignServer({
  assistantEnabled: () => enabled,
  setAssistantEnabled: value => { enabled = value; }
}, undefined, assistant);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  const optIn = await fetch(origin + '/api/settings/ai', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'enable' }),
  });
  if (!optIn.ok) throw Error((await optIn.json()).error);
  const res = await fetch(origin + '/api/assistant', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt:
        'A fictional test inn is called Lantern House. Reply only with its two-word name. Do not use any tools.',
    }),
  });
  const reply = await res.json();
  if (!res.ok) throw Error(reply.error);
  assert.match(reply.answer, /lantern house/i);
  console.log('The local HTTP assistant returned the expected synthetic answer.');
} finally {
  server.close();
}
