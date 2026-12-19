import { h } from './shared.mjs';
import { coastline, plate, surveyGeometry } from './frontier-boundaries.mjs';

export const onPlate = ([x,y]) => `left:${x*100/plate[0]}%;top:${y*100/plate[1]}%`;
const edgePath = (edges,land) => (land==='west' ? edges.slice(0,7) : edges.slice(7))
  .map(line => 'M' + line.join(' ')).join('');
const outline = region => 'M' + region.polygon.join(' ') + 'Z';

// These boundaries exist before any cities do. Clip the two sets of
// inland borders independently so no line can run through the sea or lake.
export function frontierLayer(record, kingdoms, {livery,crest,political=false,editing=false}) {
  const {edges,records} = surveyGeometry(record.frontierSurvey);
  const prefix = editing ? 'draft' : 'atlas';
  const land = Object.keys(coastline);
  const marked = kingdoms.filter(k => Object.hasOwn(records,k.id));
  const mask = name => `${prefix}-coast-${name}`;
  const clips = land.map(name =>
    `<clipPath id="${mask(name)}"><path clip-rule="evenodd" fill-rule="evenodd" d="${coastline[name]}"/></clipPath>`).join('');
  const zones = land.map(name => {
    const territories = marked.filter(k => records[k.id].land===name).map(k =>
      `<path data-realm="${h(k.id)}" d="${outline(records[k.id])}" fill="${livery(k)[2]}"/>`).join('');
    const line = name==='island' ? '' : edgePath(edges,name);
    const borders = line ? ['ink','gold'].map(stroke =>
      `<path data-edge="${name}" class="frontier-${stroke}" vector-effect="non-scaling-stroke" d="${line}"/>`).join('') : '';
    return `<g clip-path="url(#${mask(name)})">${territories}${borders}</g>`;
  }).join('');
  const labels = marked.map(k => {
    const tag = editing ? `data-node="${k.id}"` : `data-do="kingdom" data-id="${k.id}"`;
    return `<button type="button" class="frontier-name" ${tag} aria-label="${h(k.name)}" style="${onPlate(records[k.id].anchor)}">
      ${political ? crest(k) : ''}<span>${h(k.name)}</span></button>`;
  }).join('');
  return `<svg class="frontier-survey" aria-hidden="true" viewBox="0 0 ${plate.join(' ')}" preserveAspectRatio="none">
    <defs>${clips}</defs>${zones}</svg><div class="frontier-labels">${labels}</div>`;
}

// Reuse the static traced coastline while moving a vertex in the editor.
export function positionSurvey(el, changes) {
  const {edges,records}=surveyGeometry(changes);
  for (const path of el.querySelectorAll('[data-realm]'))
    path.setAttribute('d',outline(records[path.dataset.realm]));
  for (const path of el.querySelectorAll('[data-edge]'))
    path.setAttribute('d',edgePath(edges,path.dataset.edge));
}
