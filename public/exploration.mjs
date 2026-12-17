import { held, mapOf } from './shared.mjs';
import { sceneMood } from './ambience-state.mjs';
import { knownIdentity } from './table-share.mjs';
import { atlasWidth, defaultAtlasWidth, groundRecord, reachesWidth } from './atlas-scale.mjs';
export { groundRecord };

// Older saves contain only 720-mile charts. Never publish an explored image
// if the sight radius used to clip it differs from this map's scale.
const fogWidth = (fog) => (fog.mapWidth === undefined ? defaultAtlasWidth : fog.mapWidth);
export function fogFor(c, key) {
  const record = groundRecord(c, key);
  const fog = record?.exploration;
  return fog && fogWidth(fog) === atlasWidth(record) ? fog : undefined;
}
export const partyAt = (fog) => fog?.trail?.at(-1);
export const radii = [6, 12, 24, 36, 48, 72];
export const validPoint = (p) => p && [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100);
export function validFog(fog, expectedWidth) {
  return (
    fog &&
    [defaultAtlasWidth, reachesWidth].includes(fogWidth(fog)) &&
    (expectedWidth === undefined || fogWidth(fog) === expectedWidth) &&
    Number.isFinite(fog.aspect) &&
    fog.aspect > 0 &&
    Array.isArray(fog.trail) &&
    fog.trail.length > 0 &&
    fog.trail.every((p) => validPoint(p) && radii.includes(p.radius) && typeof p.link === 'boolean') &&
    Array.isArray(fog.known) &&
    fog.known.every((k) => typeof k === 'string') &&
    typeof fog.image === 'string' &&
    /^data:image\/(webp|png);base64,[A-Za-z0-9+/]+=*$/.test(fog.image)
  );
}

export function reached(fog, p) {
  if (!fog?.trail?.length || !validPoint(p)) return false;
  const width = fogWidth(fog);
  if (width !== defaultAtlasWidth && width !== reachesWidth) return false;
  return fog.trail.some((b, i) => {
    const a = b.link && i ? fog.trail[i - 1] : b;
    const dx = b.x - a.x,
      dy = (b.y - a.y) / fog.aspect,
      px = p.x - a.x,
      py = (p.y - a.y) / fog.aspect;
    const distance = dx * dx + dy * dy;
    const along = distance ? Math.max(0, Math.min(1, (px * dx + py * dy) / distance)) : 0;
    return Math.hypot(px - along * dx, py - along * dy) <= (b.radius * 100) / width;
  });
}

// Sharing a name and reaching its terrain are independent DM decisions.
// Older "visible" checkboxes alone must not disclose a campaign's landmarks.
export function knownToParty(c, e) {
  if (!e?.visible) return false;
  if (e.type !== 'location') return true;
  const fog = fogFor(c, e.mapId || 'main');
  return !!(held(e) && fog?.known?.includes(e.id) && validFog(fog) && reached(fog, e));
}
export function shareLocation(c, e, show) {
  const fog = fogFor(c, e.mapId || 'main');
  if (show && (!validFog(fog) || !reached(fog, e)))
    throw Error('Explore this location with the party before revealing it.');
  if (fog) fog.known = [...fog.known.filter((k) => k !== e.id), ...(show ? [e.id] : [])];
  e.visible = show;
}

export function playerAtlas(c, key, member) {
  const map = mapOf(c, key),
    fog = fogFor(c, map.id);
  const ready = validFog(fog);
  const party = ready ? partyAt(fog) : null;
  const entries = c.entries
    .filter((e) => knownToParty(c, e) && (e.type !== 'location' || (ready && (e.mapId || 'main') === map.id)))
    .map((e) => {
      e = knownIdentity(e, member?.characterId);
      const row = { id: e.id, type: e.type, name: e.name, summary: e.summary, visible: true };
      if (e.type === 'location') Object.assign(row, { icon: e.icon, x: e.x, y: e.y });
      return row;
    });
  // The rendered field of view is the only image sent to a player. Never
  // substitute the original URL when a DM has yet to place the party.
  return {
    id: 'table',
    name: map.name,
    region: map.name,
    map: ready ? fog.image : '',
    ...(ready && fog.mapWidth === reachesWidth ? { mapWidth: reachesWidth } : {}),
    fogged: true,
    night: c.night === true,
    mood: sceneMood(c),
    party: party ? { x: party.x, y: party.y, radius: party.radius } : null,
    entries,
    links: [],
  };
}

function trace(ctx, trail, w, h, width) {
  ctx.beginPath();
  for (const [i, p] of trail.entries()) {
    const x = (p.x * w) / 100,
      y = (p.y * h) / 100,
      r = (p.radius * w) / width;
    const dot = (a, b) => {
      ctx.moveTo(a + r, b);
      ctx.arc(a, b, r, 0, Math.PI * 2);
      ctx.closePath();
    };
    dot(x, y);
    if (!p.link || !i) continue;
    const prev = trail[i - 1],
      px = (prev.x * w) / 100,
      py = (prev.y * h) / 100;
    const theta = Math.atan2(y - py, x - px),
      dx = -Math.sin(theta) * r,
      dy = Math.cos(theta) * r;
    dot(px, py);
    ctx.moveTo(px - dx, py - dy);
    ctx.lineTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
    ctx.lineTo(px + dx, py + dy);
    ctx.closePath();
  }
}

export function shadeAtlas(canvas, trail, point, aspect, width = defaultAtlasWidth) {
  const g = canvas.getContext('2d');
  const w = (canvas.width = 1536),
    h = (canvas.height = Math.max(1, Math.min(4096, Math.round(w / aspect))));
  g.fillStyle = 'rgba(6,17,24,.66)';
  g.fillRect(0, 0, w, h);
  trace(g, trail, w, h, width);
  g.globalCompositeOperation = 'destination-out';
  g.fill();
  g.globalCompositeOperation = 'source-over';
  if (point) {
    trace(g, [...trail, point], w, h, width);
    g.clip();
    g.fillStyle = 'rgba(252,213,122,.24)';
    g.fillRect(0, 0, w, h);
    g.beginPath();
    g.arc((w * point.x) / 100, (h * point.y) / 100, (w * point.radius) / width, 0, Math.PI * 2);
    g.lineWidth = (5 * defaultAtlasWidth) / width;
    g.strokeStyle = '#ffda8c';
    g.stroke();
  }
}

// Draw into a fresh, opaque bitmap, with the terrain clipped before it
// touches the destination. Changing CSS or opening this image cannot unmask it.
export async function renderExploration(c, key, trail) {
  if (!trail.length) return null;
  const record = groundRecord(c, key);
  const width = atlasWidth(record);
  let original = mapOf(c, key).image;
  if (record.atlasPack === 'reaches' && !record.customArtwork) original = '/art/reaches-terrain.png';
  else if (record.atlasPack === 'steam' && !record.customArtwork) original = '/art/steam-terrain.png';
  else if (record.atlasPack === 'embersea' && !record.customArtwork) original = '/art/embersea-terrain.png';
  else if (original === '/art/coast.png') original = '/art/coast-terrain.png';
  let img = null;
  if (original) {
    img = new Image();
    img.src = original;
    await img.decode().catch(() => {
      if (original === '/art/reaches-terrain.png' && globalThis.document?.body?.dataset.guest === 'dm')
        throw Error('Terrain unavailable. Ask the host to move the party. You can still open town maps.');
      throw Error('Unable to load the atlas. The party did not move.');
    });
  }
  const aspect = img ? img.naturalWidth / img.naturalHeight : 1.5;
  const canvas = document.createElement('canvas');
  const w = (canvas.width = Math.max(
    1,
    Math.round(Math.min(img?.naturalWidth || 1536, 2560, 2560 * aspect)),
  ));
  const h = (canvas.height = Math.max(1, Math.round(w / aspect)));
  const g = canvas.getContext('2d', { alpha: false });
  g.fillStyle = '#101e22';
  g.fillRect(0, 0, w, h);
  trace(g, trail, w, h, width);
  g.clip();
  if (img) g.drawImage(img, 0, 0, w, h);
  else {
    g.fillStyle = '#647464';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#9fac9866';
    for (let i = 0; i < Math.max(w, h); i += w / 32) {
      g.fillRect(i, 0, 1, h);
      g.fillRect(0, i, w, 1);
    }
  }
  const fog = { aspect, trail, known: [], image: canvas.toDataURL('image/webp', 0.94) };
  if (width !== defaultAtlasWidth) fog.mapWidth = width;
  fog.known = (fogFor(c, key)?.known || []).filter((id) => {
    const e = c.entries.find((entry) => entry.id === id);
    return e?.type === 'location' && (e.mapId || 'main') === key && reached(fog, e);
  });
  if (!validFog(fog, width)) throw Error('Could not prepare the player map.');
  return fog;
}
