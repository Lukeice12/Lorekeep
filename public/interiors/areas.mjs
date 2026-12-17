export const shapes = { line: 'Line', circle: 'Circle', cone: 'Cone', cube: 'Cube', ping: 'Ping' };
export function validTemplate(a) {
  return !!a && typeof a.type === 'string' && Object.hasOwn(shapes,a.type) &&
    [a.x,a.y,a.endX,a.endY].every(v => Number.isFinite(v) && v >= 0 && v <= 512) &&
    Number.isFinite(a.size) && a.size >= 0.5 && a.size <= 120;
}
export const angle = a => Math.atan2(a.endY-a.y,a.endX-a.x);
export function covered(a, point) {
  const dx = point.x-a.x, dy = point.y-a.y, c = Math.cos(angle(a)), s = Math.sin(angle(a));
  const along = c*dx+s*dy, across = Math.abs(c*dy-s*dx);
  if (a.type === 'circle') return Math.hypot(dx,dy) <= a.size / 2;
  if (a.type === 'cube') return Math.max(Math.abs(dx),Math.abs(dy)) <= a.size / 2;
  if (a.type === 'ping') return false;
  return along >= 0 && along <= a.size && across <= (a.type === 'cone' ? along/2 : .5);
}
