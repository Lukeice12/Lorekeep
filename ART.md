# Lorekeep art

## The Age of Steam

ImageGen painted the [continuous world landscape](public/art/steam-world.png) using the supplied geography and the city layout studies. Its mountains, districts, harbours, streets and railways share a single 1,672 × 941 scene. [Exploration terrain](public/art/steam-terrain.png) is a separate, unmarked painting used for player fog. The server limits both originals to DMs.

[Interactive city boundaries](public/steam-layer.mjs) follow the landscape and link to [editable city plans](public/interiors/steam-cities.mjs). Rain, floating lights, a rotating sun crystal and night lighting use SVG and CSS with a reduced-motion option. Open the atlas as a DM for the labelled overview.

## The Four Reaches

ImageGen painted the [campaign cover](public/art/reaches-cover.png), [DM atlas](public/art/reaches.png) and [terrain for exploration](public/art/reaches-terrain.png). The 1,536 × 1,024 atlas has four causeways leading to a glacial capital. The terrain version removes the roads, buildings and bridges before fog of war is applied. The world spans 3,600 × 2,400 miles in play.

The [location coordinates](public/meridian-lore.mjs) refer to the unscaled DM painting. The rope walks, moving lights in Glimmerfell, pins, realm borders and travel routes are separate overlays. Local scenes use editable floors, props, lights and doors from the builder.

## Earlier illustrations

The built-in ImageGen tool painted the world illustrations, campaign cover and seven portrait sheets. The new edition repaints the existing cartography and portraits with brighter highlights and shadow detail, preserving site coordinates and portrait indices. The kingdom shields, map borders, icon, buildings, furnishings and material textures use original vector and procedural drawing code.

The four indoor source textures were drawn from scratch in [build-floors.mjs](scripts/build-floors.mjs). Run `node scripts/build-floors.mjs --check` to verify the generated atlas. The original bitmap sources and mark are backed up locally under `.build-assets/legacy-art/`. The historical prompts below document the original art direction.

The [Embersea terrain](public/art/embersea-terrain.png) and [coast terrain](public/art/coast-terrain.png) are ImageGen edits of the corresponding illustrations with painted settlements and other landmarks removed. The DM app clips these layers to explored ground before sharing the resulting image with players.

## Bestiary and player portraits

Six new 6 × 6 sheets provide 216 illustrated token choices. ImageGen created the [adventurers](public/art/kin.png), [lineages](public/art/lineages.png), [wildlife](public/art/animals.png), [farm and companion animals](public/art/homestead.png), [monsters](public/art/monsters.png) and [magical creatures](public/art/wonders.png) for Lorekeep. Related profiles share some portraits. The [face index](public/faces.mjs) preserves the original 16 people and selects the same art for cards, character sheets and the battle map.

## [The Embersea](public/art/embersea.png)

An original 1536 × 1024 ink and watercolour atlas generated with ImageGen. The illustration combines a northern glacier, inland lakes, western forests, a sheltered island harbour and a volcanic range beside the southeastern desert. The [site coordinates](public/embersea.mjs) and [gazetteer](public/meridian-lore.mjs) are separate from the artwork, so each campaign can edit, move and reveal its own locations.

## [Regional map](public/art/coast.png)

```text
Use case: illustration-story
Asset type: Full-bleed illustrated regional world map for a premium tabletop fantasy atlas, 3:2 LANDSCAPE, 2304 x 1536 or highest quality. Art only.
Create a stunning hand-inked and watercolored fantasy cartographer's map. True overhead view, many finely drawn small isometric pen-and-ink landmarks. A great asymmetrical temperate coastal peninsula reaches down from the north, washed on the left and lower edge by a muted dusty blue teal ocean and dotted with irregular offshore islands. About 70 percent land. The far right is land with forests. This is a MAP, with a large readable geography, like an elaborate human-made vintage illustrated book endpaper. Detailed but calm and legible, with a strong focal point. Dramatic northwestern mountain ridges inked with fine warm dark brown hatchwork, ivory snowy tips, a separate smaller range east. A sinuous blue river starts in the northern mountains, runs through a central warm ochre river plain, branching into the bay. Small winding roads through golden fields, sage, moss and dark pine-green forests made of hundreds of individually hand-drawn trees, little lakes, cliffs and ravines. At the center of the image a beautiful small but distinct medieval walled castle town with slate and terracotta roofs, bridge and towers on the river. A few other widely separated tiny clusters of rustic roofs, an isolated ruined tower, a lighthouse on the coast. Include tiny inked sailing vessels in the sea and thin rippling coastal contour lines. Elegant old-world artistry, rich luminous mineral pigments on warm light honey parchment, aged paper grain with subtle speckling throughout. The colorful yet muted watercolor fills of muted turquoise sea and lush green forests must be very distinct from the warm straw yellow plains. Fine precise pen detail at high resolution all the way to the edges. No perspective horizon or sky. Completely BORDERLESS, edge to edge, no desk or paper edges. 
Absolutely NO text whatsoever, no letters, no pseudo-writing, no labels, no numerals, no banners, no icons, no pins, no cartouche, no borders, no compass rose, no grid, no UI, no watermark. The labels and ornaments will be added via code.
```

## [Campaign cover](public/art/keep.png)

```text
Use case: illustration-story
Asset type: 16:9 horizontal full bleed fantasy campaign cover illustration, without text, also cropped to a wide miniature banner.
A hauntingly beautiful romantic landscape painting of the sea-lashed coast of an original medieval fantasy kingdom. In the center on a high rocky sea cliff rises a solitary, magnificent many-spired weathered citadel with tiny golden-lit windows. Below it a small shore town clings to the cliff. Heavy windblown blue-gray clouds part for a dramatically glowing band of peach-gold sunset right behind the castle, rim lighting the towers. Deep pine forest on left, distant towering pale jagged mountains, a sinuous jade-blue bay, low rolling fog drifting around the cliffs, a tiny flock of birds. Deep shadow in the lower third where the coast meets the sea. Cinematic sweeping environmental concept art for a high-end storybook, traditionally painted gouache and oils with dry brush texture and confident edges. Rich dark cool petrol blue and forest green shadows, dusky copper gold highlights. Tiny distant details, vast and timeless. Clear central silhouette especially when very small. No people in foreground, no weapons, no text, no frame, no symbols, no watermark.
```

## World builder

The 255 furniture and scenery illustrations are original SVG drawings assembled locally by [the prop library](public/interiors/props.mjs). All 203 earlier drawings received new detail or materials while keeping their footprints. The [workshop collection](public/interiors/prop-workshop.mjs) adds 36 original pieces for trades, luxury furnishings and clutter. The [royal court](public/interiors/prop-court.mjs) and [taproom](public/interiors/prop-taproom.mjs) pieces add 16 new objects. The [dungeon collection](public/interiors/prop-relics.mjs) adds ten movable pieces including a pipe organ, a sluice wheel and a dragon skull. The [twelve roof designs](public/interiors/prop-roofs.mjs) use tile courses, gables, dormers and turrets for town exteriors. Walls, windows, doors, grids and lights are rendered in the browser. [Terrain textures](public/interiors/terrain.mjs) use seeded noise, irregular stone patterns, water ripples and drawn foliage. The scenes in the map library are built from editable geometry and props. The prompts below record the earlier portrait and floor designs.

Distant furnishings and map previews use a [packed PNG](public/art/prop-sheet.png) drawn from those same SVGs. Close views use the original vectors. After changing prop artwork, run `node scripts/build-prop-sheet.mjs` with Chrome and Playwright available to refresh the image and its [cell coordinates](public/interiors/prop-sheet.mjs). No campaign data is used.

### [Sixteen token portraits](public/art/people.png)

```text
Use case: illustration-story. Asset: a SQUARE 4 by 4 sprite sheet of 16 painted head portraits for original tabletop fantasy NPC tokens. Exactly four equal width columns and exactly four equal height rows, edge to edge, no gaps, no grid outlines, no text or lettering or logos. Each of the 16 cells is a perfect square, painted right up to the edge of its own muted contrasting dark solid background. Each cell has one complete large centered HEAD of an ADULT character with hair and the top of the shoulders. Front or slight three-quarter face. These will be cut with a circular mask inside each square, thus center eyes exactly at the middle of EACH cell, do not overlap one cell into another, keep all facial features within the central 70% of each tile. Highly polished exquisite fantasy gouache game portraits, warm rim light, charming and distinct faces, earthy saturated color, expressive eyes, painterly brush strokes, sharp highlights, readable at a small size, traditional grounded medieval attire. 
First row: 1 genial smiling red bearded stocky innkeeper in russet, 2 brown-skinned human woman traveler with thick dark curls and teal kerchief, 3 stern weathered gray haired human male captain in blue, 4 pale blond pointy-eared female elf archivist wearing moss green.
Second row: 1 elder brown-skinned woman alchemist with white curly hair and gold spectacles, 2 male half-orc with muted green skin small tusks and a topknot, 3 young adult human woman with copper hair and freckles and an apron, 4 a silver-haired adult male drow elf with slate blue skin.
Third row: 1 pale older wizard man with long white beard in blue cap, 2 friendly Black priest with neatly trimmed beard wearing ochre trim, 3 weathered middle-aged lady dwarf with dark red braids, 4 auburn-haired human bard man with a jaunty plum beret.
Fourth row: 1 red-skinned tiefling woman with small curved horns, 2 east Asian woman in deep red with black hair bun, 3 scarred stubbly human scout man with worn forest green hood, 4 copper-scaled anthropomorphic dragonkin with reptilian face and bright eyes. 
Perfect 4x4 checkerboard of 16 seamless SQUARE portraits on a square canvas, uniform scale, no ovals, no borders, no icons, no captions.
```

### [Floor materials](public/art/floors.png)

```text
Use case: stylized-concept. A game asset library texture atlas, a perfect SQUARE neatly divided into 2 columns and 2 rows of EQUAL square painted material textures, exactly four large square seamless texture samples edge-to-edge with a sharp cut at the middle horizontal and vertical, NO gaps, NO borders. For a premium hand drawn tabletop RPG battlemat. Strictly orthographic top down view, flat even diffuse lighting, tileable textures with subtle variation and wear and finely inked seams. Slightly stylized gouache, muted rich natural pigment colors. No perspective, no shadows of surroundings, no foreground elements, no lighting hotspots, decorative edging, no text, titles or numbers, absolutely no furniture or objects.
Top left quarter: rich warm medium honey oak wood floor texture, horizontal wooden planks, about 16 courses tall, lengths vary staggered with small iron nails, elegant knots, warm polished soft wear.
Top right quarter: cool grey slightly moss tinted weathered flagstone floor, cobbled paving of varied sized large slate stone masonry blocks with worn edges and tiny cracks, around eight courses high.
Bottom left quarter: pale creamy travertine limestone ancient marble tile floor laid in large regular square tiles, subtly veined, around eight courses high.
Bottom right quarter: luxurious intricate traditional dark walnut herringbone parquet wooden flooring, with natural variation.
Fill each quadrant to edges. All four samples perfectly aligned with seams at the 50 percent horizontal and vertical midpoints.
```

## Arrival cards

`public/art/scenes.png` is an ImageGen painting sheet for **Atmosphere**. Nine original fantasy landscapes share a 1536 × 1024 image in three rows. The top row shows a canal district, an inn and a forest. The second row shows a dungeon stair, a lighthouse and a snowy village. The bottom row shows a desert city, floating islands and a camp under the stars. Cards select a single panel in CSS. The paintings contain no campaign-specific pins or labels.

