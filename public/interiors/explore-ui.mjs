import { $, h, input, check, opt, select } from '../shared.mjs';
import { interactionSummary } from './object-actions.mjs';
import { doorState, floorRules, openPassage } from './explore.mjs';

export const paintTool = (tool) => ['reveal', 'cover', 'restore'].includes(tool);
export const visibleRoster = (people) => new Map([...people].filter(([, e]) => e.visible));
export function explorationButton(level, button) {
  const pending = level.objects.filter((o) => o.request).length;
  const fog = floorRules(level).mode !== 'open';
  return button('explore', pending ? 'Footprints' : fog ? 'EyeOff' : 'Eye',
    pending ? 'Requests · ' + pending : 'Explore', '', pending ? 'move-alert' : fog ? 'lit' : '',
    fog ? 'Player fog is on · Manage sight, movement and the DM preview' : 'Exploration · Fog, sight and player movement');
}
export function explorationDialog(host, level, people, view, button, save) {
  const rules = floorRules(level);
  const characters = level.objects.filter((o) =>
    o.kind === 'token' && !o.hidden && people.get(o.entryId)?.type === 'character' && people.get(o.entryId).visible);
  const pending = level.objects.filter((o) => o.request);
  const requests = pending.map((o) => {
    const r = o.request;
    const detail = r.action==='interact'?interactionSummary(level,o) : r.action === 'extinguish' ? 'Extinguish a nearby light' :
      r.action === 'door' ? (r.state === 'open' ? 'Open' : 'Close') + ' a door' :
      'Move to ' + r.x + ', ' + r.y + ' · ' + Math.round(5 * Math.hypot(r.x - r.fromX, r.y - r.fromY)) + ' ft';
    return `<div class="explore-request"><div><strong>${h(people.get(o.entryId)?.name)}</strong>
      <small>${h(detail)}</small></div>${button('approveMove', 'CircleCheck', 'Allow', o.id)}
      ${button('denyMove', 'X', 'Decline', o.id)}</div>`;
  }).join('');
  const choices = (options, selected) => Object.entries(options).map(([v, title]) => opt(v, title, selected)).join('');
  host.dialog(
    'Explore · ' + level.name,
    (pending.length ? '<div class="explore-requests">' + requests + '</div>' : '') +
      select('sightMode', 'What players can see', choices({
        open: 'Entire floor · fog off', manual: 'Only areas I reveal',
        party: 'Party sight · combine character views', individual: 'Personal sight · assigned character only',
      }, rules.mode)) +
      `<div id="explore-sight" class="stack">
        ${input('sightRadius', 'Default sight in squares', rules.radius, 'type="number" min="1" max="36" required')}
        <small>Each square is 5 ft. Shared character tokens provide sight. Walls and closed doors block it.
        Set a different range from a character’s inspector.</small>
        ${check('remember', 'Remember explored rooms in dim outline', !!rules.remember)}
        <small>Only floor materials and walls are remembered. Party and personal maps stay separate.
        Cover marks conceal even remembered areas.</small>
        ${rules.memory?.length ? check('forget', 'Forget all earlier views of this floor', false) : ''}
        ${check('nightSight', 'Require light beyond adjacent squares', !!rules.nightSight)}
        <small>Visible lamps and carried lights illuminate areas in sight. Set darkvision or give a character
        a light in the inspector. This rule works independently of the day and night colours.</small>
        ${!characters.length ? '<p class="explore-warn">Place and share at least one party member to activate sight.</p>' : ''}
        <div id="explore-eye">
          ${select('visionId', 'Preview through', opt('', 'Unassigned player', view.visionId) +
            characters.map((o) => opt(o.entryId, people.get(o.entryId).name, view.visionId)).join(''))}
          <small>Unassigned players and presentation windows see only areas you reveal.</small>
        </div></div>
        <div id="explore-paint" class="stack">
          <small>Drag a box to reveal it to everyone, cover it even in sight, or clear marks to restore normal sight.
          Hidden rooms and objects always stay private.</small>
          <div class="explore-brushes">
            ${button('paintFog', 'Eye', 'Reveal', 'reveal')}
            ${button('paintFog', 'EyeOff', 'Cover', 'cover')}
            ${button('paintFog', 'Eraser', 'Clear marks', 'restore')}
          </div>
          ${check('showFog', 'Preview player fog on my map', !!view.previewFog)}
          <small>Your map stays clear by default. Painting fog previews it temporarily. Player visibility is unchanged by this preview.</small>
          ${rules.reveal?.length || rules.cover?.length ? check('resetFog', 'Remove all reveal and cover marks on this floor', false) : ''}
        </div>` +
      select('movement', 'Movement and unlocked doors', choices({
        dm: 'DM only', ask: 'Ask me to approve each action', free: 'Allow assigned players to act',
      }, rules.movement)) +
      '<small>Players can drag their own shared, unlocked token up to 6 clear squares per move and use a door within 2 squares. The DM handles locked doors and changing floors.</small>',
    (values) => save(values, ''), 'Save floor rules',
  );
  const mode = $('dialog [name=sightMode]');
  mode.onchange = () => {
    $('#explore-sight').hidden = !['party', 'individual'].includes(mode.value);
    $('#explore-eye').hidden = mode.value !== 'individual';
    $('#explore-paint').hidden = mode.value === 'open';
  };
  mode.onchange();
}
export function explorationInspector(o, e, target, button) {
  let html = '';
  if (o.kind === 'door' && !o.arch && o.durability?.hp !== 0) {
    const state = doorState(o);
    html = o.hidden ? '<small>Secret door · Reveal it before opening it.</small>' :
      state === 'broken' ? '<small>Broken door · Passage is clear.</small>' +
        button('doorState', 'Hammer', 'Repair and close', 'closed', 'inspect-wide') :
      `<div class="explore-door">
        ${state === 'locked' ? button('doorState', 'LockOpen', 'Unlock door', 'closed') :
          button('doorState', state === 'open' ? 'DoorClosed' : 'DoorOpen',
          state === 'open' ? 'Close door' : 'Open door', state === 'open' ? 'closed' : 'open')}
        ${state !== 'locked' ? button('doorState', 'Lock', 'Lock door', 'locked') : ''}
        ${button('doorState', 'Hammer', 'Break door', 'broken')}</div>`;
  }
  if (e?.type === 'character')
    html += button('vision', 'Eye', o.visionRadius ? 'Sight · ' + o.visionRadius * 5 + ' ft' : 'Character sight', '', 'inspect-wide');
  if (target && !o.hidden && (o.kind !== 'door' || openPassage(o)))
    html += button('travel', 'Footprints', 'Take party to ' + target.name, target.id, 'inspect-wide');
  return html;
}
export function guestHint(level) {
  if (!level.control) return level.sight && !level.sight.length ?
    '<div class="explore-hint">Waiting for the DM to reveal this floor</div>' : '';
  const { movement, pending } = level.control;
  return `<div class="explore-hint" role="status">${pending ? 'Waiting for DM approval' :
    (movement === 'ask' ? 'DM approval · ' : '') + 'Drag your token up to 6 squares or tap a nearby door' +
    (level.objects.some(o=>o.interaction)?' · Click a nearby object to use it':'')+
    (level.objects.some(o=>o.canExtinguish)?' · Click a nearby light to put it out':'')}</div>`;
}
