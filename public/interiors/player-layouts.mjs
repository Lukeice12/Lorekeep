// The guest renderer uses only the published floor. Do not send the DM's
// catalogue, location index or authored dungeon notes to a player session.
export const labyrinths = [],
  atlasMaps = [],
  atlasTowns = [],
  depths = [],
  wildlands = [],
  townsWithInteriors = [],
  settlements = [],
  encounters = [],
  houses = [],
  wizardTowers = [],
  guildhouses = [],
  shops = [],
  inns = [],
  taverns = [],
  taproomMaps = [],
  realmMaps = [],
  courts = [],
  smithies = [];
export const promptName = 'Encounter prompt';
export const isRoof = (o) => o?.kind === 'prop' && (o.asset?.startsWith('roof-') || o.structure==='roof' && o.asset?.startsWith('realm-'));
export const isAddress = (o) => isRoof(o) && !!o.toFloor;
export function connectRoof() {
  throw Error('Only DMs can edit buildings.');
}
