// Each plan uses a variable-width grid. Neighbouring non-empty cells
// connect, + is an open junction, . is void, and paired numbers link storeys.
// Letters specify the architecture and dressing in dungeon-rooms.mjs.
import { dice } from './prop-ink.mjs';
import { furnish, chambers } from './dungeon-rooms.mjs';
const environments = {
  basalt: ['gloom', 'lava', 'night', 'stone', 'brazier'],
  abyss: ['gloom', 'deepwater', 'night', 'walnut', 'crystals'],
  polar: ['shale', 'ice', 'marble', 'night', 'snow-fir'],
  salt: ['deepwater', 'water', 'stone', 'boardwalk', 'reeds'],
  marsh: ['swamp', 'mud', 'moss', 'boardwalk', 'reeds'],
  moss: ['pine', 'mossland', 'moss', 'oldroad', 'tree'],
  rust: ['gloom', 'clay', 'brick', 'stone', 'rubble'],
  sand: ['dune', 'sandstone', 'sand', 'tile', 'palm'],
  royal: ['grass', 'meadow', 'marble', 'brickroad', 'hedge'],
  dark: ['gloom', 'shale', 'stone', 'night', 'boulder'],
  frost: ['deepwater', 'ice', 'night', 'marble', 'crystals'],
  root: ['needles', 'mossland', 'walnut', 'moss', 'mushrooms'],
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const span = (xs, i) => 2 + sum(xs.slice(0, i)) + xs[i] / 2;
const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const tier = (name, pattern, environment, brief, notes) => ({
  name,
  rows: pattern.split('/'),
  environment,
  brief,
  notes,
});

export function dungeon(key, name, theme, widths, heights, description, keywords, cast, ...tiers) {
  const w = sum(widths) + 4,
    h = sum(heights) + 4;
  const links = new Map();
  const levels = tiers.map(({ rows, ...tier }, index) => {
    const cells = [];
    for (const [j, row] of rows.entries()) {
      for (const [i, symbol] of [...row].entries()) {
        if (symbol === '.') continue;
        const x = span(widths, i),
          y = span(heights, j);
        const junction = symbol === '+';
        const axis = i + j + index;
        const rx = junction ? 1.9 : widths[i] / 2 - (axis % 3 === 0 ? 2 : 1.55);
        const ry = junction ? 1.9 : heights[j] / 2 - (axis % 3 === 1 ? 2 : 1.55);
        const cell = { symbol, x, y, i, j, rx, ry, junction, exits: [] };
        cells.push(cell);
        if (/\d/.test(symbol)) {
          const prev = links.get(symbol);
          if (prev) {
            cell.to = prev.index;
            prev.cell.to = index;
            links.delete(symbol);
          } else links.set(symbol, { index, cell });
        }
      }
    }
    for (const cell of cells)
      cell.exits = directions.map(([dx, dy]) =>
        cells.find((c) => c.i === cell.i + dx && c.j === cell.j + dy),
      );
    return { ...tier, cells };
  });
  const tags = [
    theme,
    keywords,
    'dungeon crawl adventure multi level rooms puzzles secrets',
    ...tiers.map((t) => t.name),
  ].join(' ');
  return {
    key,
    name,
    w,
    h,
    category: 'Dungeons',
    theme,
    description,
    tags,
    floors: levels.length,
    build(api) {
      for (const [index, level] of levels.entries()) {
        const { cells, environment } = level;
        const [ground, accent, stone, paving, trim] = environments[environment];
        api.level(level.name);
        const base = api.surface(0, 0, w, h, ground);
        base.layer = 'terrain';
        base.note = level.brief;
        base.name = level.name;
        const random = dice([...level.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 11));
        // Keep the banks in one piece as the channel winds under bridges.
        // Narrow cracks and wider shallows use the same seeded centreline.
        const across = random() < 0.5;
        const axis = across ? w : h;
        const cross = across ? h : w;
        const angle = random() * Math.PI * 2;
        const breadth = environment === 'basalt' ? 0.067 : environment === 'salt' ? 0.17 : 0.11;
        const bank = [],
          opposite = [];
        const offset = 0.38 + random() * 0.24;
        if (!['dark', 'rust'].includes(environment)) {
          for (let step = 0; step <= 64; step++) {
            const t = step / 64;
            const bend = angle + t * 6.28,
              pos = t * axis;
            const mid =
              cross *
              (offset + Math.sin(bend) * 0.18 + Math.sin(bend * 2.7) * 0.053 + 0.012 * (random() - 0.5));
            for (const sign of [-1, 1]) {
              const edge =
                mid + sign * cross * breadth * (0.73 + Math.cos(bend * 3.1 + sign) * 0.25 + 0.22 * random());
              const v = Math.max(0.25, Math.min(cross - 0.25, edge));
              (sign < 0 ? bank : opposite).push(across ? [pos, v] : [v, pos]);
            }
          }
          api.poly(accent, bank.concat(opposite.reverse())).layer = 'terrain';
        }
        for (const [j, height] of heights.entries())
          for (const [i, width] of widths.entries()) {
            if (cells.some((c) => c.i === i && c.j === j)) continue;
            const x = span(widths, i) + (random() - 0.5) * width * 0.22,
              y = span(heights, j) + (random() - 0.5) * height * 0.22;
            const phase = random() * Math.PI * 2;
            if (random() < (ground === 'gloom' ? 0.28 : 0.45)) {
              // Scatter narrow rock shelves and pools beside the main channel.
              const radius = 0.22 + random() * 0.14;
              const shelf = Array.from({ length: 28 }, (_, k) => {
                const a = (k * Math.PI) / 14;
                const r =
                  radius * (0.86 + 0.15 * Math.sin(a * 3 + phase) + 0.09 * Math.cos(a * 7) + random() * 0.14);
                const u = r * Math.cos(a),
                  v = r * Math.sin(a) * 0.52;
                return [
                  x + width * (u * Math.cos(phase) - v * Math.sin(phase)),
                  y + height * (u * Math.sin(phase) + v * Math.cos(phase)),
                ];
              });
              api.poly(accent, shelf).layer = 'terrain';
            }
            const scenery = {
              moss: ['tree', 'shrub', 'grave', 'rubble'],
              root: ['mushrooms', 'tree', 'stump', 'shrub'],
              polar: ['snow-fir', 'snow-fir', 'boulder', 'rubble'],
              royal: ['tree', 'garden', 'statue', 'flowers'],
              salt: ['reeds', 'lily-pads', 'boulder'],
              marsh: ['reeds', 'stump', 'lily-pads'],
              rust: ['boulder', 'rubble', 'woodpile'],
              dark: ['boulder', 'rubble', 'bones', 'web'],
              sand: ['palm', 'rubble', 'column', 'boulder'],
              basalt: ['boulder', 'brazier', 'crystals'],
            }[environment] || [trim, 'rubble', 'crystals'];
            const n = 3 + Math.floor(random() * 4);
            for (let k = 0; k < n; k++) {
              const angle = phase + (k * Math.PI * 2) / n,
                offset = 0.12 + 0.15 * random();
              api.put(
                scenery[Math.floor(random() * scenery.length)],
                x + width * offset * Math.sin(angle),
                y + height * offset * Math.cos(angle),
                0,
                0.87 + random() * 0.72,
              );
            }
          }
        // Open ends line up with the flat faces of the chamber walls. The
        // narrow passages are continuous at a bend and never cross a room.
        for (const c of cells) {
          const { x, y, rx, ry, exits } = c;
          if (c.junction) {
            api.surface(x - rx, y - ry, rx * 2, ry * 2, paving).layer = 'indoor';
            if (random() < 0.63) api.put(['mosaic', 'grate', 'mat'][Math.floor(random() * 3)], x, y, 0, 0.89);
            const sx = random() > 0.5 ? 1 : -1,
              sy = random() > 0.5 ? 1 : -1;
            for (const sign of [-1, 1]) {
              const px = x + sx * sign * 1.52,
                py = y + sy * sign * 1.52;
              api.put('post', px, py);
              api.put('lantern', px, py);
            }
            for (const [d, [dx, dy]] of directions.entries())
              if (!exits[d])
                api.wall(
                  x + dx * rx + dy * rx,
                  y + dy * ry - dx * ry,
                  x + dx * rx - dy * rx,
                  y + dy * ry + dx * ry,
                );
          }
          if (exits[1]) {
            const a = x + rx,
              b = exits[1].x - exits[1].rx;
            api.surface(a, y - 1.9, b - a, 3.8, paving).layer = 'indoor';
            for (const s of [-1.9, 1.9]) api.wall(a, y + s, b, y + s);
          }
          if (exits[2]) {
            const a = y + ry,
              b = exits[2].y - exits[2].ry;
            api.surface(x - 1.9, a, 3.8, b - a, paving).layer = 'indoor';
            for (const s of [-1.9, 1.9]) api.wall(x + s, a, x + s, b);
          }
        }
        for (const cell of cells) {
          const { symbol: s, x, y, i, j, rx, ry, exits, to } = cell;
          if (cell.junction) continue;
          const [title, style, shape] = chambers[s] || chambers.stair;
          const material = style || stone;
          let room;
          if (shape === 'round' || shape === 'bevel') {
            const cut = Math.min(rx - 2.05, ry - 2.05, 3);
            // Faceted rotundas have four straight, four-square-wide door faces.
            const u = Math.min(rx * 0.54, 2.1),
              v = Math.min(ry * 0.54, 2.1);
            const points = (
              shape === 'round'
                ? [
                    [-u, -ry],
                    [u, -ry],
                    [rx * 0.77, -ry * 0.77],
                    [rx, -v],
                    [rx, v],
                    [rx * 0.77, ry * 0.77],
                    [u, ry],
                    [-u, ry],
                    [-rx * 0.77, ry * 0.77],
                    [-rx, v],
                    [-rx, -v],
                    [-rx * 0.77, -ry * 0.77],
                  ]
                : [
                    [-rx + cut, -ry],
                    [rx - cut, -ry],
                    [rx, -ry + cut],
                    [rx, ry - cut],
                    [rx - cut, ry],
                    [-rx + cut, ry],
                    [-rx, ry - cut],
                    [-rx, -ry + cut],
                  ]
            ).map(([a, b]) => [x + a, y + b]);
            room = api.poly(material, points);
            room.layer = 'indoor';
            points.forEach(([a, b], k) => api.wall(a, b, ...points[(k + 1) % points.length]));
          } else room = api.room(x - rx, y - ry, rx * 2, ry * 2, material);
          room.name = title;
          const note = level.notes[s];
          if (note) room.note = note;
          let entrance = -1;
          if (s === 'E') {
            entrance = [2, 0, 1, 3].find((d) => !exits[d]) ?? -1;
          }
          for (const [d, [dx, dy]] of directions.entries())
            if (exits[d] || d === entrance) {
              const door = api.door(x + dx * rx, y + dy * ry, dx ? 90 : 0, entrance === d ? 3.5 : 2.65);
              if (entrance === d) {
                door.name = 'Main entrance';
                const a = x + dx * (rx + 1.4),
                  b = y + dy * (ry + 1.4);
                api.put('portico', a, b, dx ? 90 : 0, 1.46);
                for (const s of [-1, 1]) api.put('brazier', a + 2.55 * dy * s, b + 2.55 * dx * s);
              }
            }
          if (to !== undefined) {
            const asset = Number(s) >= 6 ? 'ladder' : Number(s) % 2 === 0 ? 'spiral-stairs' : 'stairs';
            const l = api.stair(asset, x, y, to < index ? 180 : 0, to);
            l.name = (asset === 'ladder' ? 'Ladder' : 'Stairs') + ' to ' + levels[to].name;
            const supports = {
              salt: ['lantern', 'post'],
              marsh: ['lantern', 'barrel'],
              frost: ['crystals', 'column'],
              polar: ['ice-prism', 'column'],
              root: ['mushrooms', 'stump'],
              moss: ['lantern', 'urn'],
              royal: ['candelabra', 'statue'],
              sand: ['offering', 'column'],
              rust: ['chain', 'brazier'],
              basalt: ['brazier', 'post'],
              abyss: ['orb', 'crystals'],
            }[environment] || ['brazier', 'column'];
            for (const a of [-1, 1]) {
              api.put(supports[0], x + a * (rx - 2), y - (ry - 2));
              api.put(supports[1], x + a * (rx - 2), y + (ry - 2));
            }
          } else furnish(api, cell, (i + 2 * j + index) % 4, entrance);
        }
        for (const [levelNo, where, who, person, role, summary] of cast) {
          if (levelNo !== index + 1) continue;
          const here = cells.find((c) => c.symbol === where);
          api.npc(who, person, here.x, here.y + 2.24, false, role, summary);
        }
      }
    },
  };
}
