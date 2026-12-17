import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSeed } from '../seed.mjs';
import { relationshipTree } from '../public/records.mjs';
import { beyondURL, mapBeyondFields } from '../public/characters.mjs';
import { directPrompt } from '../public/assistant.mjs';

test('Beyonds links are canonical and reject foreign hosts, scripts and lookalikes', () => {
  const expected = 'https://www.dndbeyond.com/characters/123';
  for (const v of [
    '123',
    'http://ddb.ac/characters/123/example',
    'https://dndbeyond.com/profile/A/characters/123',
    '#bad',
    expected + '?test=1',
  ]) {
    assert.equal(beyondURL(v), v === '#bad' ? '' : expected);
  }
  for (const v of [
    'javascript:1',
    '//example.org',
    'https://dndbeyond.com.example.org/characters/123',
    'https://www.dndbeyond.com@other.org/characters/123',
  ])
    assert.equal(beyondURL(v), '');
});
test('sheet field aliases preserve absent and ambiguous fields for review', () => {
  assert.deepEqual(
    mapBeyondFields([
      ['Page 1.Character Name', 'A'],
      ['Class', 'Cleric'],
      ['Level', 4],
      ['Initiative', '−1'],
      ['Armor Class', '13'],
      ['Passive Wisdom (Perception)', '16'],
      ['HPCurrent', '5'],
      ['HPMax', '27 HP'],
      ['Player email', 'test'],
    ]),
    { name: 'A', classLevel: 'Cleric 4', initiativeBonus: -1, ac: 13, passive: 16, maxHp: 27 },
  );
  assert.deepEqual(
    mapBeyondFields([
      ['HPCurrent', '7'],
      ['AC', '14 or 17'],
      ['Initiative', '+3 plus d4'],
    ]),
    {},
  );
});
test('tree follows successive NPC connections without looping and can be depth limited', () => {
  const c = {
    entries: ['a', 'b', 'c', 'd'].map((id) => ({ id, type: 'npc' })),
    links: [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'd'],
      ['d', 'b'],
    ].map(([from, to]) => ({ from, to, label: 'friend' })),
  };
  const a = relationshipTree(c, 'a', 5);
  assert.equal(a.children[0].key, 'b');
  assert.deepEqual(
    a.children[0].children.map((n) => n.key),
    ['c', 'd'],
  );
  assert(a.children[0].children.every((n) => n.children.length === 0));
  assert.deepEqual(relationshipTree(c, 'a', 1).children[0].children, []);
});
test('assistant privacy excludes notes, relationships, player names and linked URLs from public mode', () => {
  const c = makeSeed();
  c.name = 'PRIVATE';
  c.notes = 'PRIVATE';
  c.tracker = { chapter: 'PRIVATE' };
  const [a, b] = c.entries;
  a.name = 'PRIVATE';
  a.visible = false;
  Object.assign(b, {
    secret: 'PRIVATE',
    player: 'PLAYER',
    beyond: 'URL-HERE',
    portrait: 'IMAGE-HERE',
    summary: 'Visible',
  });
  c.links.push({ id: 'k', from: a.id, to: b.id, label: 'PRIVATE' });
  const d = { safe: true, question: 'Recap', focus: b.id };
  assert.throws(() => directPrompt(c, d), /shared entry/);
  c.exploration = {
    aspect: 1.5,
    trail: [{ x: b.x, y: b.y, radius: 24, link: false }],
    known: [b.id],
    image: 'data:image/webp;base64,QQ==',
  };
  const prompt = directPrompt(c, d);
  assert(prompt.includes('Visible'));
  assert(!/PRIVATE|PLAYER|URL-HERE|IMAGE-HERE/.test(prompt));
  assert.throws(() => directPrompt(c, { ...d, focus: a.id }));
  const privatePrompt = directPrompt(c, { ...d, safe: false });
  assert(privatePrompt.includes('PRIVATE'));
  assert(!/URL-HERE|IMAGE-HERE|PLAYER/.test(privatePrompt));
});
