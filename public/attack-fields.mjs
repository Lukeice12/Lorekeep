import { h, icon, input } from './shared.mjs';
import { attackDamage, attackError, attackLengths, attackLimit, mergeAttacks } from './sheet-attacks.mjs';

const bonus = value => value == null ? '' : (value >= 0 ? '+' : '') + value;
const rowFields = (row, i) => `<div class="row">
  ${input('attackName' + i, 'Attack name', row.name, 'required maxlength="' + attackLengths.name + '"')}
  ${row.meta ? '<input type="hidden" name="attackMeta'+i+'" value="'+h(JSON.stringify(row.meta))+'">' : ''}
  ${input('attackRange' + i, 'Range', row.range, 'placeholder="Melee 5 ft." maxlength="' + attackLengths.range + '"')}
</div><div class="row">
  ${input('attackHit' + i, 'To hit', bonus(row.hit), 'maxlength="5" placeholder="+7"')}
  ${input('attackDc' + i, 'Save DC', row.dc, 'type="number" min="1" max="999"')}
  ${input('attackDamage' + i, 'Damage', row.damage, 'maxlength="24" placeholder="2d6+4"')}
</div><div class="row">
  ${input('attackNotes' + i, 'Notes', row.notes, 'placeholder="Damage type, properties…" maxlength="' + attackLengths.notes + '"')}
  <button type="button" class="danger ico" data-attack-remove title="Remove attack" aria-label="Remove attack">${icon('Trash2')}</button>
</div>`;
const attackRow = (row, i) => `<div data-attack-row="${i}" class="stack">${rowFields(row, i)}</div>`;

export function attackFields(sheet) {
  return `<section class="quick-fields" data-attack-editor>
    <input type="hidden" name="attackFields" value="1">
    <div class="row wrap"><b>Attacks</b>
      <button type="button" class="push" data-attack-add>${icon('Plus', 16)}Add attack</button></div>
    <small>Enter a hit bonus or save DC. Damage can be dice like 2d6+4 or a fixed value like 5.</small>
    ${(sheet.attacks || []).map(attackRow).join('')}
  </section>`;
}

export function attacksFrom(values) {
  const rows = [];
  for (const key of Object.keys(values)) {
    const match = /^attackName(\d+)$/.exec(key);
    if (!match) continue;
    const read = field => (values['attack' + field + match[1]] || '').trim();
    const hit = read('Hit').replace(/[−–]/g, '-'), dc = read('Dc'), damage = read('Damage');
    const row = {
      name: read('Name'), hit: hit ? (/^[+-]?\d{1,3}$/.test(hit) ? Number(hit) : NaN) : null,
      damage: attackDamage(damage) || damage, range: read('Range'), notes: read('Notes'),
      dc: dc ? Number(dc) : null,
    };
    if (read('Meta')) row.meta=JSON.parse(read('Meta'));
    rows.push(row);
  }
  const error = attackError(rows);
  if (error) throw Error(error);
  return rows;
}

function updateLimit(editor) {
  const count = editor.querySelectorAll('[data-attack-row]:not([hidden])').length;
  const add = editor.querySelector('[data-attack-add]');
  add.disabled = count >= attackLimit;
  add.title = add.disabled ? 'Keep up to ' + attackLimit + ' attacks.' : '';
}

export function bindAttackFields(form) {
  const editor = form?.querySelector('[data-attack-editor]');
  if (!editor) return;
  updateLimit(editor);
  editor.onclick = event => {
    if (event.target.closest('[data-attack-add]')) {
      const last = editor.lastElementChild.dataset.attackRow;
      editor.insertAdjacentHTML('beforeend', attackRow({}, last == null ? 0 : +last + 1));
      editor.lastElementChild.querySelector('input').focus();
    } else if (event.target.closest('[data-attack-remove]')) {
      const row = event.target.closest('[data-attack-row]');
      const review = form.querySelector('[data-review-attack="' + row.dataset.attackRow + '"]');
      if (review) {
        review.checked = false;
        // Keep this row's position so Use all can restore it later.
        row.hidden = true;
        row.replaceChildren();
      } else row.remove();
    } else return;
    updateLimit(editor);
  };
}

const description = row => row ? [
  row.range, row.hit == null ? '' : bonus(row.hit) + ' to hit',
  row.dc == null ? '' : 'DC ' + row.dc, row.damage, row.notes,
].filter(Boolean).join(' · ') : '';

// Each incoming attack gets its own choice. Changing one checkbox must not
// discard manual changes to a different attack or to an unrelated sheet field.
export function reviewAttacks(form, current = [], incoming) {
  const editor = form.querySelector('[data-attack-editor]');
  if (!editor || !incoming?.length) return [];
  const merged = mergeAttacks(current, incoming);
  editor.querySelectorAll('[data-attack-row]').forEach(row => row.remove());
  editor.insertAdjacentHTML('beforeend', merged.map(attackRow).join(''));
  updateLimit(editor);
  const changes = [];
  merged.forEach((next, index) => {
    const old = current[index];
    if (old && Object.keys(next).every(key => old[key] === next[key])) return;
    const row = editor.querySelector('[data-attack-row="' + index + '"]');
    changes.push({
      title: 'Attack · ' + next.name,
      before: description(old), value: description(next),
      attack: index,
      apply(checked) {
        const selected = checked ? next : old;
        row.hidden = !selected;
        row.innerHTML = selected ? rowFields(selected, index) : '';
        updateLimit(editor);
      },
    });
  });
  return changes;
}
