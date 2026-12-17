// No campaign writes or AI calls. Pick the outcome once, before animation.
// Rejection sampling gives each face equal probability, even on unusual dice.
function face(sides) {
  const max = 2 ** 32 - (2 ** 32 % sides);
  const bytes = new Uint32Array(1);
  do crypto.getRandomValues(bytes); while (bytes[0] >= max);
  return bytes[0] % sides + 1;
}
export const signed = n => (n >= 0 ? '+' : '') + n;
export const d20 = mod => '1d20' + (mod ? signed(mod) : '');
export function parseDice(text) {
  const formula = String(text).replace(/\s/g, '').replaceAll('−','-').toLowerCase();
  if (/^\d{1,5}$/.test(formula)) return { formula, count:0, sides:0, mod:Number(formula) };
  const m = /^(\d{0,3})d(\d{1,5})([+-]\d{1,5})?$/.exec(formula);
  if (!m || +(m[1] || 1) < 1 || +m[1] > 100 || +m[2] < 2 || +m[2] > 10000)
    throw Error('Try 1d20+7, 2d6+4 or a fixed amount. Use up to 100 dice.');
  const count = Number(m[1] || 1), sides = Number(m[2]), mod = Number(m[3] || 0);
  return { formula:count + 'd' + sides + (mod ? signed(mod) : ''), count, sides, mod };
}
export function castDice(text, mode='normal', random=face) {
  const parsed = parseDice(text);
  const { count, sides, mod } = parsed;
  if (count !== 1 || sides !== 20 || !['advantage','disadvantage'].includes(mode)) mode = 'normal';
  const values = Array.from({length:mode === 'normal' ? count : 2}, () => random(sides));
  const kept = mode === 'normal' ? null : (mode === 'advantage' ? Math.max(...values) : Math.min(...values));
  const total = (kept ?? values.reduce((a,b) => a+b, 0)) + mod;
  const natural = count === 1 && sides === 20 ? kept ?? values[0] : null;
  let breakdown = 'Fixed amount';
  if (count) breakdown = (kept == null ? values.join(' + ') : values.join(' / ') + ' → ' + kept) +
    (mod ? (mod < 0 ? ' − ' : ' + ') + Math.abs(mod) : '');
  return { ...parsed, mode, values, total, natural, breakdown };
}
