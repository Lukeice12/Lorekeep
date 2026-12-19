// Both the browser guest listener and the installed player bundle use these
// substitutions. Private campaign generators and NPC stat blocks stay out of
// the player view. A co-DM loads the separate DM interface after signing in.
export function guestModule(resource) {
  const portraits = resource === '/interiors/npc-presets.mjs';
  const catalogue = resource === '/interiors/generate.mjs' ||
    /^\/interiors\/(labyrinths|dungeon-depths|wildlands|large-towns|realm-maps|taproom-maps|settlements|settlements-towns|settlements-pieces|encounters|houses|wizard-towers|guildhouses|shops|inns|smithies|taverns|courts|atlas-expansion|atlas-venues|atlas-voyages|atlas-cities)\.mjs$/.test(
      resource,
    );
  const atlasData = resource === '/app.mjs' || /^\/(?:interiors\/)?frontier[\w-]*\.mjs$/.test(resource) ||
    /^\/interiors\/(?:realm|taproom)-maps-[\w-]+\.mjs$/.test(resource) ||
    /^\/npc-(roster|locations)\.mjs$/.test(resource) ||
    /^\/atlas\/reaches\/(index|lore|geography)\.mjs$/.test(resource) ||
    /^\/(?:interiors\/)?reaches[\w-]*\.mjs$/.test(resource) ||
    (resource !== '/interiors/steam-city-art.mjs' && /^\/(?:interiors\/)?steam-[\w-]+\.mjs$/.test(resource)) ||
    /^\/interiors\/district-(ui|plans|art[\w-]*)\.mjs$/.test(resource) ||
    /^\/(embersea|meridian-lore|atlas-guide|kingdoms|heraldry|kingdom-guide|treasury-dm|living-world|world-clock|rolls-dm|cartographer|studio|studio-tools|studio-map|encounter-packs|bestiary(?:-[\w-]+)?|legacy(?:-state|-forms|-rules)?|mechanisms(?:-dm)?|session-(?:dm|run)|simulation(?:-dm)?)\.mjs$/.test(resource);
  if (atlasData) return null;
  if (portraits) return '/interiors/player-presets.mjs';
  if (catalogue) return '/interiors/player-layouts.mjs';
  return resource;
}
