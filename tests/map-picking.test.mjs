import test from 'node:test';
import assert from 'node:assert/strict';
import { hit, ordered, shape, token } from '../public/interiors/model.mjs';
import { strokeShape } from '../public/interiors/outdoors.mjs';
import { inViewport, pointerCandidates } from '../public/interiors/render.mjs';

test('spatial lookup preserves the exact frontmost hit at section boundaries', () => {
  const tiles = Array.from({length: 960}, (_, i) =>
    shape('floor', (i % 40) * 5 + 2, Math.floor(i / 40) * 5 + 2, 4, 3, i * 31 % 360, {locked: i % 9 === 0}));
  const route = strokeShape([[1, 1], [22, 38], [49, 37], [135, 44]], 2.5, 'stone', 'path');
  const room = shape('room', 92, 63, 180, 110, 0, { locked: true });
  const piece = shape('prop', 24 - Math.SQRT2 - .01, 24, 2, 2, 45);
  const marker = { ...token('tiny', 91, 46), w: 8, h: 1 };
  const study = shape('floor', 49, 97, 9, 7, 27, { outline: [[0, 0], [1, 0], [.35, 1]] });
  const rows = ordered([room, ...tiles, study, route, piece, marker]);
  const points = [{x:24.22, y:24}, {x:91,y:49.9}, ...rows.filter((_,i) => i%3===0)];
  for (let x = 0; x <= 192; x += 24) for (let y = 0; y <= 120; y += 24)
    for (const d of [-.26, 0, .26]) points.push({x:x+d, y:y-d});
  assert.equal(hit(rows,points[0],.2),piece);
  assert.equal(hit(rows,points[1],.2),marker);
  for (const point of points) {
    const near = pointerCandidates(rows,point);
    assert.ok(near.length < rows.length / 4);
    for (const pad of [0,.2]) for (const skip of [false,true])
      assert.equal(hit(near,point,pad,skip), hit(rows,point,pad,skip));
    assert.deepEqual(inViewport(rows,point.x-9,point.y-13,point.x+14,point.y+7),
      inViewport(rows,point.x-9,point.y-13,point.x+14,point.y+7,false));
  }
  const edited = rows.map(o => o === marker ? {...o,x:170} : o);
  assert.equal(hit(pointerCandidates(edited,{x:170,y:46}),{x:170,y:46}).id, marker.id);
  assert.equal(hit(pointerCandidates(rows,points[1]),points[1],.2), marker);
});
