import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { draftLibrary, mergeLibrary } from '../public/store.mjs';
import { inverseEdit, replayEdit } from '../public/interiors/history.mjs';
import { classicProps as props, propSVG } from '../public/interiors/props.mjs';
import { cells, sourceHash } from '../public/interiors/prop-sheet.mjs';

test('editing one campaign leaves the merge base intact and reuses inactive maps', () => {
  const library = {
    revision: 7,
    campaigns: [
      {
        id: 'a',
        name: 'A',
        entries: [{ id: 'one', name: 'Alden' }],
        interiors: [{ id: 'i', floors: [{ objects: [] }] }],
      },
      { id: 'b', name: 'B', entries: [], interiors: [{ id: 'k', floors: [{ objects: [] }] }] },
    ],
  };
  const before = structuredClone(library);
  const draft = draftLibrary(library, 'a');
  assert.equal(draft.campaigns[1].interiors, library.campaigns[1].interiors);
  draft.campaigns[0].interiors[0].floors[0].objects.push({ id: 'door' });
  draft.campaigns[1].name = 'Different name';
  draft.campaigns.push({ id: 'c', name: 'C' });
  assert.deepEqual(library, before);
  const remote = structuredClone(before);
  remote.revision++;
  remote.campaigns[0].entries[0].name = 'Finn';
  const merged = mergeLibrary(library, draft, remote);
  assert.equal(merged.campaigns[0].entries[0].name, 'Finn');
  assert.deepEqual(merged.campaigns[0].interiors, draft.campaigns[0].interiors);
  assert.deepEqual(
    merged.campaigns.map((c) => c.name),
    ['A', 'Different name', 'C'],
  );
  remote.campaigns[1].name = 'Conflict';
  assert.throws(() => mergeLibrary(library, draft, remote), /Concurrent change/);
});

test('one object edit retains only that object across 60 saves, undo and redo', () => {
  const originals = Array.from({ length: 500 }, (_, id) => ({
    id,
    x: id,
    route: [
      [id, 0],
      [id + 1, 1],
    ],
  }));
  let live = structuredClone(originals);
  const undo = [],
    redo = [];
  // Each save returns new objects from the server. History cannot rely on their identity across saves.
  function change(next, stack) {
    const delta = inverseEdit(live, next);
    assert.equal(delta.restore.length, 1);
    stack.push(delta);
    live = JSON.parse(JSON.stringify(next));
  }
  for (let i = 0; i < 60; i++) {
    change(
      live.map((o, j) =>
        j === i + 210
          ? {
              ...o,
              x: -1,
              route: [
                [0, 1],
                [i, 3],
              ],
            }
          : o,
      ),
      undo,
    );
  }
  const edited = structuredClone(live);
  while (undo.length) change(replayEdit(live, undo.pop()), redo);
  assert.deepEqual(live, originals);
  while (redo.length) change(replayEdit(live, redo.pop()), undo);
  assert.deepEqual(live, edited);
});

test('history handles inserts, cuts, reordered layers, duplicates and empty floors in both directions', () => {
  const a = { id: 'a', x: 10 },
    b = { id: 'b', x: 10 },
    c = { id: 'c', x: 10 },
    d = { id: 'd', x: 12 };
  const before = [a, b, c];
  for (const next of [
    [],
    [a, b, c],
    [d, a, b, c],
    [a, d, b, c],
    [a, b, c, d],
    [b],
    [a, c],
    [b, c, a],
    [d, c],
    [c, b, a],
  ]) {
    const undo = inverseEdit(before, next);
    const restored = replayEdit(structuredClone(next), undo);
    assert.deepEqual(restored, before);
    assert.deepEqual(replayEdit(structuredClone(restored), inverseEdit(next, restored)), next);
  }
  assert.equal(inverseEdit(before, [...before, d]).restore.length, 0);
  assert.deepEqual(before, [a, b, c]);
});

test('the overview texture has a current, separate, proportional cell for every prop', async () => {
  const png = await readFile(new URL('../public/art/prop-sheet.png', import.meta.url));
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20);
  const sources = props.map((p) => [p.id, propSVG(p.id)]);
  const digest = createHash('sha256').update(JSON.stringify(sources)).digest('hex');
  assert.equal(sourceHash, digest, 'Run node scripts/build-prop-sheet.mjs after changing the prop artwork');
  assert.equal(Object.keys(cells).length, props.length);
  const seen = [];
  for (const [id, svg] of sources) {
    const [x, y, w, h] = cells[id];
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, id);
    const [, W, H] = svg.match(/width="(\d+)" height="(\d+)"/);
    assert.ok(Math.abs(w * H - h * W) <= Math.max(W, H), id);
    for (const [a, b, c, d] of seen) assert.ok(a + c <= x || b + d <= y || x + w <= a || y + h <= b, id);
    seen.push(cells[id]);
  }
});
