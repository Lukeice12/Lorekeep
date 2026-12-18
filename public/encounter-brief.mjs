import { h } from './shared.mjs';

const heading = 'DM encounter · ';
const labels = [['hook', 'Hook'], ['field', 'Terrain'], ['tactics', 'Tactics'], ['twist', 'Turning point']];

// Keep a single readable, editable copy of the brief in the existing Secrets
// field. The combat tracker can read it without loading the scene library.
const noteText = scene => labels.map(([key, label]) => label + '\n' + scene[key]).join('\n\n');
export const privateBrief = scene => heading + scene.title + '\n\n' + noteText(scene);
export const previewNotes = scene => briefBody(noteText(scene));

function briefBody(text) {
  return '<div class="encounter-notes">' + text.split('\n\n').map(part => {
    const [label, ...lines] = part.split('\n');
    return '<div>' + (lines.length ? '<small class="caps">' + h(label) + '</small>' : '') +
      '<p class="prose">' + h(lines.length ? lines.join('\n') : part) + '</p></div>';
  }).join('') + '</div>';
}

export function combatBriefs(c) {
  if (!c.combat.combatants.length) return '';
  const active = new Set(c.combat.combatants.map(a => a.entryId));
  const notes = new Map();
  for (const e of c.entries) {
    if (e.type !== 'npc' || !e.secret?.startsWith(heading)) continue;
    const [title, ...parts] = e.secret.slice(heading.length).split('\n\n');
    if (!active.has(e.id) && (title !== c.combat.title || notes.has(title))) continue;
    notes.set(title, parts.join('\n\n'));
  }
  return Array.from(notes, ([title, text]) => '<details class="battle-brief panel"><summary>DM notes · ' +
    h(title) + '</summary>' + briefBody(text) + '</details>').join('');
}
