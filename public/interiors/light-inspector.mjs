import { isLightSource, lightRanges, lightSettings, validLight } from './light-sources.mjs';

export function lightInspector(o, catalog) {
  if (o.kind !== 'prop') return '';
  const lit = isLightSource(o), native = isLightSource({ ...o, light: undefined });
  const settings = lightSettings(o, catalog);
  const number = (key, title, unit) => {
    const [min, max] = lightRanges[key];
    return `<label class="field"><span>${title} <small>${unit}</small></span>
      <input type="number" step="any" min="${min}" max="${max}" required name="lamp-${key}" value="${settings[key]}"></label>`;
  };
  const check = (key, title, checked = settings[key]) =>
    `<label class="check"><input type="checkbox" name="lamp-${key}" ${checked ? 'checked' : ''}>${title}</label>`;
  return `<details class="lamp-panel" ${lit ? 'open' : ''}>
    <summary>Light ${lit ? '' : '<small>Add a glow</small>'}</summary>
    <div class="lamp-layout">
      ${native ? '' : check('enabled', 'Make this object a light source', lit)}
      <div class="lamp-fields">
        <label class="field"><span>Colour</span><input type="color" name="lamp-color" value="${settings.color}"></label>
        ${number('bright', 'Bright to', 'ft')}
        ${number('radius', 'Dim to', 'ft')}
        ${number('brightness', 'Brightness', '%')}
        ${number('flicker', 'Flicker', '%')}
        ${number('bounce', 'Room bounce', '%')}
        ${number('shadow', 'Shadows', '%')}
        ${number('direction', 'Direction', '°')}
        ${number('cone', 'Cone', '°')}
      </div>
      <small>Measure both ranges from the source. A 360° cone shines in all directions.
        A 0° beam points right and turns with the object. Closed walls always block light.</small>
      ${check('nightOnly', 'Switch on at night and off at dawn')}
      ${check('sight', 'Extend sight when the floor requires light')}
      ${check('playerExtinguish', 'Let nearby players put out this light')}
      ${o.light && native ? check('reset', 'Restore the original light settings on save', false) : ''}
    </div>
  </details>`;
}

// Works with the standard host.dialog values as well as a standalone form.
// Save overrides only. An ordinary edit must not pin the range of a lamp
// that still follows the scale of its artwork.
export function readLightInspector(container, o, catalog) {
  if (o.kind !== 'prop') return undefined;
  const read = (key) => {
    const name = 'lamp-' + key;
    if (container.querySelector) {
      const field = container.querySelector('[name="' + name + '"]');
      return field?.type === 'checkbox' ? field.checked : field?.value;
    }
    return container[name];
  };
  if (read('color') == null) return o.light;
  const original = { ...o, light: undefined };
  const native = isLightSource(original);
  if (read('reset') || (!native && !read('enabled'))) return undefined;
  const defaults = lightSettings(original, catalog), current = lightSettings(o, catalog);
  const values = { color: read('color') };
  for (const key of Object.keys(lightRanges)) values[key] = Number(read(key));
  for (const key of ['nightOnly', 'sight', 'playerExtinguish']) values[key] = !!read(key);
  if (values.bright > values.radius) throw Error('Bright light must end at or before the dim light range.');
  if (!validLight(values)) throw Error('Check the light colour and ranges.');
  const result = {};
  for (const [k, value] of Object.entries(values)) {
    if (value === current[k] && !Object.hasOwn(o.light || {}, k) &&
        !(k === 'bright' && values.radius !== current.radius)) continue;
    if (value !== defaults[k] || (k === 'bright' && values.radius !== defaults.radius))
      result[k] = value;
  }
  return !native || Object.keys(result).length ? result : undefined;
}
