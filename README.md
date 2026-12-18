# Lorekeep

A local workspace for preparing and running tabletop campaigns on Windows. The game data is yours. The map, notes, dice and trackers work offline.

## Windows desktop

[Download Lorekeep for Windows x64](https://github.com/Lukeice12/Lorekeep-Downloads/releases/latest/download/Lorekeep-Setup-x64.msi) or [share the public download page](https://github.com/Lukeice12/Lorekeep-Downloads). The MSI adds **Lorekeep** to your desktop and Start menu. For the portable version, extract the ZIP and run **Lorekeep.exe**. Press **F11** for full screen. To play with a friend, choose **Join game** in the sidebar. Paste the entire group code and enter your name, or paste a personal invitation.

**Automatic updates** are on by default for Windows installations. Lorekeep checks public GitHub releases when it opens and every four hours. Verified updates install after you close Lorekeep. Open **Settings → App updates** to check now or copy the download link. If version 0.1.12 asks for a GitHub login, run the current MSI once. The portable ZIP updates manually.

To keep using an existing library, close the browser host and choose **Manage campaigns → Local data → Use existing library** in the campaign menu. Select `data\campaigns.sqlite` and reopen Lorekeep. [Installation notes](desktop/RELEASE.md) cover data locations and requirements. [Build instructions](desktop/README.md) cover creating the Windows packages from source.

In the desktop app, use the campaign menu to **Explore the Age of Steam** and the sidebar to switch tools. The localhost links below are shortcuts for the browser version.

## The Age of Steam

[Open The Age of Steam](http://127.0.0.1:4173/#steam) while Lorekeep is running. On a new installation the link offers to create the campaign. To add the atlas alongside a different campaign’s existing map, open the map menu and choose **Add the Age of Steam**.

- Click a city anywhere within its streets to preview its editable local map. **Boundaries** shows where clicks will land. Zoom in for 27 building shortcuts. For example, select **Grand Terminus** in Kana, then **Open map** to enter the station.
- **Explore** searches names, landmarks and local maps. Each city has its own street plan. The 17 cities have 265 entrances leading to 365 regionally furnished floors. All 152 Age of Steam maps include local scenery and lighting. Read the [map guide](MAPPING-UPDATE.md#exploring-the-redecorated-age-of-steam) for highlights, district expansions and saved campaign checkpoints.
- The northern gatehouse in Kana has a passage to **The Sky Tower**. **The Drowned Eye** lies offshore northwest of Vernie. Each dungeon has seven floors.
- The map starts hidden. In **Travel**, set the party’s starting point to reveal a patch of terrain. Share discovered locations separately. City maps, DM leads and the complete painting stay private.
- Only Kana and its linked tower are saved at the start. Other plans are created when entered. Building edits persist on local maps. The landscape painting stays fixed. Moving a pin moves its travel point and disables the old clickable footprint for that location.

## Run the browser version from source

Double-click **Open Lorekeep.cmd**. The first launch creates the database and opens [Lorekeep](http://127.0.0.1:4173/). Leave its window open while you play. If the server is already running, the launcher opens the existing workspace. In a terminal, run `npm start` to start the server without opening a browser. Use Node.js 24.2 or newer. No package install is needed to play.

**Starter Atlas** is a separate example with an illustrated map and eight editable locations. It contains no prescribed plot. Select the campaign artwork in the sidebar and choose **New campaign** for an empty codex and trackers. Choose a blank grid, use the illustration without pins, or supply your own image.

## Run a session

Open [Run Session](http://127.0.0.1:4173/#run) for private controls beside your map. The [phases 10–19 guide](EXPANSION.md) covers setup, checkpoints, dungeon triggers and the new game systems. Jump directly to [Cities](http://127.0.0.1:4173/#builder/cities), [World simulation](http://127.0.0.1:4173/#simulation), [Estates & downtime](http://127.0.0.1:4173/#legacy) or [DM Studio](http://127.0.0.1:4173/#studio).

1. Prepare a location in the [map generator](http://127.0.0.1:4173/#cartographer). Towns have furnished buildings and dungeons can have up to five connected levels. A seed repeats the layout. Choose a new seed to vary it, or use a saved map as a blueprint. Saving creates an independent, editable map. A blueprint leaves the original tokens and live exploration behind.
2. In [World builder](http://127.0.0.1:4173/#builder), add character tokens from **People**. Check **Explore** on each floor before sharing. Invite players and assign their characters in [Play together](http://127.0.0.1:4173/#players).
3. Use [Living world](http://127.0.0.1:4173/#world) to set the calendar, weather, daylight and travel pace. Use [Atmosphere](http://127.0.0.1:4173/#atmosphere) to preview and present arrival art. The weather and music control on a map is local to each listener.
4. Open [Discord rolls](http://127.0.0.1:4173/#rolls) for initiative or checks. In the builder, the crossed swords open combat on the map. The ruler measures distance and previews spell areas.
5. Award loot and review trades in the [Treasury](http://127.0.0.1:4173/#treasury). Log what happened, record NPC memories and review any due events before the next session.

## Bestiary

Open [Bestiary](http://127.0.0.1:4173/#bestiary) in the World section. The 874 reference entries live outside campaign saves. Search for a creature or trait, filter by type, size, movement or challenge rating, then open a portrait. The star saves a favorite on this device. **Random pick** draws from the filtered results.

- **Races** offers 76 ancestry ideas. Create a player character or an NPC, or type a species on any existing sheet. **Use speed & portrait** fills those fields on request. You can keep a custom species or values from a D&D Beyond PDF. The race traits are optional house rules.
- **Animals** has 252 profiles including farm animals, pets, wildlife, swarms and giant beasts. **Monsters** has 546 profiles including dragons, undead, humanoids and alternate forms. See [sources and licensing](SRD.md) for the distinction between reference material and house rules.
- **My creatures** holds up to 250 custom monsters and animals in this campaign. Create one, adapt a reference profile or import a single creature file. You can edit or duplicate a template, place a copy, add it to the encounter planner and roll its actions. Changing a template leaves creatures already in play alone. A co-DM can edit templates. An outdated encounter plan asks you to review a changed creature before you add it.
- **Place on map** lets you select a local map and floor. Click to create a private NPC and token, or press Esc to cancel. In the builder's **People** tab, search by name to place an existing campaign member or create a new copy from the bestiary. Select the token to inspect its stats. A new copy starts hidden even on a published floor.
- **Add to combat** creates up to 20 individual private records. Enter a shared initiative from Discord or leave it blank for separate rolls. The book button in combat opens the linked NPC's stats. To use an existing creature, add it from the codex or the token inspector.
- **Add to codex** opens an editable draft. A creature's actions, defenses and skills stay with the DM. Only put information intended for the players into the public name and description. The portrait library includes shared illustrations for related creatures. Change the portrait or upload your own when editing a record.

## The Four Reaches

[Open The Four Reaches](http://127.0.0.1:4173/#reaches) to return to the atlas or create a separate campaign. You can also choose **The Four Reaches** as a starting map under **New campaign**. To add it as a second map, open the map title above **World atlas** and choose **Add the Four Reaches**.

The atlas covers 3,600 × 2,400 miles, five times the Embersea’s width and height. The full view shows five regional hubs and four bridges. Zoom in for the smaller pins, jump with **Regions**, or use **Explore** to search all 314 sites by name, region and type.

| Region | Sites | Places to start |
| --- | ---: | --- |
| The Frostheart | 44 | Walk through Wintercrown’s eight wards, climb the three storeys of the Glass Keep or take one of the four great bridges. |
| The Cinder March, north | 44 | Follow the Rolling Court through the burned front, find a water stop or meet one of eleven salvage convoys. |
| The Elderweald, west | 60 | Choose **Treehouses** to see how all 32 elven homes connect to Heartbough by rope walks. |
| Glimmerfell, east | 66 | Visit Lanternholm and its wooden neighbours. Switch on **Night** to see swarms of giant fireflies. |
| The Greenward, south | 100 | Follow the canals and railways from Bellspire into the human grasslands, with fourteen cities and eighteen farms. |

Each location has a description and a private **DM lead**. **Route to Wintercrown** plots the sequence of stops through the local hub and bridge. This is a planning tool. To move the party, choose **Travel here** on a location, preview the sight radius, then confirm **Start here** or **Move here**. Pins stay private until you choose **Reveal pin**.

Wintercrown, its eight wards, the bridges and the four outer hubs start connected in the world builder. Walking through the gates or opening their pins takes you to the same saved maps. The castle pin opens the keep inside Wintercrown. The other locations and 452 extra scene links draw on the local map library, saving editable copies as you enter them. Several locations use the same underlying layouts. The pack creates no NPCs.

The host and co-DMs can each click a town, select a floor and choose **Enter map** on the first visit or **Open map** on later visits. Both open the same saved town. Each DM can browse independently. **Travel here** moves the party on the atlas after confirmation, and **Share with players** changes the published view.

## The Embersea

[Open the Embersea](http://127.0.0.1:4173/#embersea) to visit the illustrated world or create a separate campaign if you haven't added it yet. To bring the atlas into an existing game, open the map title above **World atlas** and choose **Add the Embersea**. This adds a second map without replacing the existing one. You can also select the Embersea as the starting map of a new campaign.

The five provinces contain 60 editable locations. Explore the passes of Frostmarch, the rivers of Briarwood, the cities of the Crownlands, the islands of Saltwind and the deserts of Sunreach. All 232 playable templates are linked through these sites. The atlas adds no NPCs.

- **Explore** searches locations, building names, local scenes and encounters. Choose a province or use the site filters on the map. Zoom in to see more names. On a phone, drag to move across the world or use **Fit entire map** for an overview.
- **Enter map** opens the selected floor in the builder. Crownmere starts saved. The first visit to another map saves an editable copy with its other floors linked. **Enter building** opens a room inside the town when that building is already part of its street plan. Return via **Town streets** or **Atlas**. Use **Codex** on a pin to add notes and relationships.
- **Plot route** lets the DM click successive stops or add them from **Explore**. The map is 720 miles wide. Travel estimates use straight lines and 24 miles per day without adjusting for terrain. Routes are temporary and stay off player screens.

## Kingdoms and taverns

Open [Kingdoms](http://127.0.0.1:4173/#kingdoms) from the world atlas to see the five Embersea kingdoms or the three starter kingdoms on the Amber Coast. The political layer is private to DMs. Click a crest for the ruler, court, laws, resources, diplomatic ties and private story hook. **Sites** returns to the ordinary map.

Choose **Kingdoms → New kingdom** on any map to design a crest, choose a capital and assign territory. Each site belongs to at most one kingdom. A transfer changes the border, drawn by proximity to mapped sites. A capital stays with its kingdom until you change its seat. Edits to diplomatic ties apply to both sides. Removing a kingdom leaves its maps and locations in place.

Browse [20 bars](http://127.0.0.1:4173/#builder/bars) or [five royal courts](http://127.0.0.1:4173/#builder/courts). Three of the new [inns](http://127.0.0.1:4173/#builder/inns) also have a full bar menu. Add copies at a capital with **Add bar** or **Add court**. The Embersea atlas also offers both venue filters in **Explore**. In a tavern, open **Bar tab** to price food and drinks, read the local rumour and look up its secret. The calculator resets when closed and never changes a character sheet.

## Decoration and mapping

See the [decoration and mapping guide](MAPPING-UPDATE.md) for all 15 parts of the desktop update. Open **World builder → Furnish** to browse the artwork, preview one of 316 editable arrangements or fit one of 175 room plans to your floor. **Map library → [Districts](http://127.0.0.1:4173/#builder/districts)** has a street and three new furnished addresses for each of the 17 campaign cities. Existing saved layouts stay as you left them.

## Night mode

Click the **Night** moon in the top right of the atlas or the bottom right of the world builder. DMs and co-DMs can change the time for the whole campaign. It stays set across maps, floors and reloads. Players and presentation windows follow automatically. Night leaves the party's exploration and discoveries unchanged.

In the builder, open **Furnish → Lighting** to place a lamp, candles or a fire. Light follows the object as you move it. Walls and closed doors block it. Magical objects such as portals cast coloured light. Select one or more sources and choose **Turn off light** or **Turn on light** to change the scene. You can undo that edit. The sun button controls subtle daytime glow on the DM's own screen. Select a light and open **Edit → Light** for bright and dim distances, colour, shadows, flicker, room bounce, direction and night-only switching. A grand chandelier reaches 90 feet before any changes to its settings or scale.

## Party travel and fog of war

The DM sees a clear daytime map by default. Choose **Explore → Preview player fog on my map** to shade unseen squares temporarily. The **Fog preview** close button leaves player discovery and movement rules alone.

Each atlas starts dark for players, including older campaigns with previously visible pins. DMs see the full atlas. The party shares one saved trail per map.

1. Choose **Travel** on the atlas, click the ground or a pin, adjust **Vision** and confirm **Start here**. The first circle shows the party's surroundings. A preview stays private until you confirm.
2. Select the next stop and choose **Move here**. Leave **Reveal path** checked to uncover the route, or uncheck it for a jump. Previously explored ground stays visible. **Undo** rolls back one move and any pins outside the remaining area. **Reset exploration** clears the party's discoveries on that atlas and keeps the DM's map intact.
3. Exit Travel, open a pin on explored ground and choose **Reveal pin** to share its name, symbol, position and description. Use **Shared pin** or **Hide pin** to take it off the player map and shared codex. Villages, dungeons and other locations stay secret until you reveal each one. Passing nearby never shares a pin or an interior.
4. Preview in **Player view**. In **Play together**, publish the atlas to send players the explored terrain. Only the clipped image goes to player devices. The Four Reaches, the Embersea and the illustrated coast use separate terrain artwork without painted settlements. On custom maps, anything drawn into an explored area becomes visible, so keep secrets in DM notes and pins.

Local maps have their own sharing controls. Existing floors keep their previous visibility unless you change it. Newly generated maps start covered by default. Check the visibility shown beside the floor in **Play together**.

### Explore a local floor

- **Entire floor** shares the visible layout of this floor. **Only areas I reveal** starts dark. Drag reveal or cover boxes to mark squares, then use **Clear marks** to reset manual changes.
- **Party sight** combines the views of shared character tokens. **Personal sight** shows each assigned player their own token's view. The default radius is eight squares. Change a particular character's range in the inspector. Place a character token on the floor and share both the character and the token. An unassigned player or presentation window gets only manual reveals under personal sight. Use the character preview in **Explore** to check a seat.
- Walls and closed doors block sight. Select a door to open, shut or lock it. Secret doors must be revealed before players can use them. With **Ask me**, the DM reviews movement and door requests. With **Allow assigned players**, players can drag their token up to six clear squares per move and use unlocked doors within two squares. In **Encounter settings**, enable **Movement limit** for a cumulative allowance or **Turn order** to enforce whose turn it is.
- Use a linked passage to take the party to a different floor. The destination stays private until shared. As with all published content, covering something later cannot erase what players already saw.
- **Require light beyond adjacent squares** adds a darkness rule to party or personal sight. Set darkvision or a carried light on a character token. Visible lamps illuminate squares in line of sight. This rule is separate from the **Night** appearance toggle, so a cave can stay dark at noon. Broken doors stay open until repaired.
- Sight follows the current token position. Turn on **Remember explored rooms in dim outline** to retain floor and wall sketches without live contents. Manual reveals continue to show current details.

## Prepare a world

- **World atlas** · Select the region title to manage maps. Add a location, then click where it belongs. Drag to pan, use the wheel to zoom and use the square corners button to fit the entire map. The layers menu toggles pins, names and the grid. The location list finds pins outside the current view.
- **World codex** · Keep people, places, factions, items, lore, quests and sessions together. Search with **Ctrl K**. Tags, notes, secrets and objectives are searchable by the DM.
- **Relationships** · Link two entries with a phrase such as “reports to”. Choose a person and trace up to five degrees of connections. Selecting another person centers the tree on them. Each record appears once in the tree to prevent loops. The complete link list keeps every relationship.
- **Campaign tracker** · Record your current chapter, in-world date, party location and situation. The tracker groups completed and open quests, session history and upcoming games.
- **Quest log** · Add an objective per line. Mark goals complete by clicking them in the quest. Edit a quest to change its overall status.
- **Session journal** · Save planned scenes, then edit the session to mark it played and add the outcome.

## Build local maps and interiors

On a computer with limited memory, turn on **Settings → World builder → Reduce map memory**. This option applies to this browser the next time you open the builder. Chrome can use less graphics memory, though panning or zooming a large town may be slower. Switching it off restores the default rendering mode. Campaigns and other players are unaffected.

Open [World builder](http://127.0.0.1:4173/#builder) → **Map library** or the gold **New map** button. To start from an atlas location, choose **New local map** in its record. One location can have several maps. Use the folder or the current map name to open **Saved maps**.

**Map library** has 232 editable maps across 767 levels. Search by name or filter by **Wilderness** (20), **Towns** (17), **Cities** (5), **Interiors** (124), **Encounters** (20), **Coasts** (10) and **Dungeons** (36). Multi-level maps have a floor selector on the preview. NPCs start private. Uncheck **Include editable example NPCs** to omit them.

Open [Furnished interiors](http://127.0.0.1:4173/#builder/interiors) or **Build → Browse furnished interiors**. Use **Shops**, **Blacksmiths**, **Guildhouses**, **Houses**, **Wizard towers**, **Inns**, **Bars** or **Royal courts** to narrow the results. Each card shows the layout size in squares. The size filter uses the longer side, with small up to 20, medium 21–30, and large 31 or more.

- **Create map** makes an independent building with all its floors and stair links. Give it a name and optional atlas location. **Fit layout** changes the canvas to the minimum dimensions for that building.
- **Place on current map** adds the previewed floor to the current scene. Move the preview, press **R** to turn it and click once to place it. **Esc** cancels. Furniture and walls stay separately editable. Only people on the selected floor are added. Stairs are unlinked until you edit them. **Ctrl Z** undoes placement and leaves the NPC records in the codex.

The [14 houses](http://127.0.0.1:4173/#builder/houses) range from a cooper’s cottage to a working farmstead and a two-storey manor. Every home includes a separate bedroom, cooking facilities and seating. The 14 plans have 25 bedrooms and 34 beds between them. Changes to a template only apply to new copies. The [five wizard towers](http://127.0.0.1:4173/#builder/towers) include Asterglass Spire’s five circular floors and the paired towers of the Joined Moons. Click a stair, ladder or hatch to travel to the named destination.

### Expand a town

Open [World builder](http://127.0.0.1:4173/#builder) on a town’s street level. Select an empty **+** at the north, east, south or west edge to preview a neighbouring district. Try **New layout**, switch the preview to night or click a roof to inspect the rooms before adding it. You can also link a saved map or draw your own streets.

For a larger city, choose **Districts → Grow town → Full city · 3 × 3**. The Trade hub preset takes a fresh Crownmere from 33 to 143 enterable buildings across nine districts. Choose an outer district to keep expanding. Existing districts stay in place.

Press **G** to browse the town or search for a building. Use **Shift + an arrow** on the street to travel. The DM chooses who moves and which floor to share. See the [district guide](BUILDER-EXPANSION.md#town-districts) for layouts, visibility and return trips.

### Towns with interiors

Open [Towns with interiors](http://127.0.0.1:4173/#builder/towns) or **Build → Towns with interiors**. Click a roof in the preview to see inside. **Create map** adds the whole town, including every interior and staircase, even if you are previewing an upper floor. Entering buildings does not create additional copies.

| Town | Squares | Buildings | Interior levels |
| --- | --- | ---: | ---: |
| Willowcross | 150 × 108 | 21 | 30 |
| Kestrel Quay | 158 × 114 | 20 | 28 |
| Stillwinter | 144 × 120 | 22 | 34 |
| The Citrine Gates | 156 × 118 | 21 | 30 |
| Crownmere | 196 × 152 | 33 | 53 |

- **Enter a building** by double-clicking its roof with Select active. You can also tap the roof and choose **Enter**, or open **Buildings** to search by name or trade. **Town streets** returns to the previous street view from any storey. You can also select the exit door on the ground floor.
- **Add a building** on the first floor of your map. Choose **Furnish → Town buildings**, place a roof and choose **Add a furnished interior**. Choose a layout, name it and decide whether to include the example residents. Only layouts that fit the current canvas are listed. You can also use **Edit → Leads to** to connect a roof to an existing floor.
- **Share just the current floor** using player view or the table controls. Sharing the streets excludes the interiors, private notes and unshared people. Entering a building in the editor leaves the published floor unchanged until you choose to share a different floor.

### Dungeons

Open [Dungeons](http://127.0.0.1:4173/#builder/dungeons) or **Build → Browse dungeons**. Filter by theme and minimum depth. Browse 36 dungeon templates, including the eight-level *Eight Cities Below*. The [builder guide](BUILDER-EXPANSION.md) describes the new sites and connections.

- **Scout the route** using the floor selector or the **Passages** buttons in the preview. In *The Nine Wakes*, for example, the western ladder lets the party skip the flooded nave. **Create map** saves an editable copy with every floor linked, starting at the entrance. Existing maps stay unchanged.
- **Run a floor** by opening **DM notes**. Search for a location or clue and select the note to centre the map on it. Choose **Edit** to change the text. Use **Passages** to visit connected floors, or select a staircase or ladder on the map. The DM decides when traps, puzzles and story consequences take effect.
- **Share a floor** when the party is ready. Choose **Explore** to limit the shared scene to manually revealed squares or live sight. Player view omits private notes, passage destinations, other floors and unshared NPCs.

### Import a battle map

In **World builder** choose **Import battle map**. Select a PNG, JPEG or WebP of up to 12 MiB. Check the preview and enter 10–512 squares on each side. Each square represents five feet. The import creates a new map with your artwork underneath the other layers. By default it starts covered by manual fog. Use **My artwork → Set ground** to reuse a map.

Use **Import sticker** for scenery, **Import reveal art** for a hidden clue and **People → Import token** for a figure. The inspector lets you hide or reveal an image again. Guests receive only visible pixels of the battle map. Hiding artwork prevents future access but cannot recall a copy someone already saw. Keep any text meant only for the DM in the private notes. Lorekeep fits maps to a 2,048-pixel edge and other artwork to a 1,536-pixel edge. Keep your original images.

### Encounters

For a prepared fight, open **Combat tracker → Build encounter → Browse encounters**. Choose from 48 scenes across eight settings, check the party budget and read the private notes. Choose **Stage roster**, adjust the creatures and select **Add to combat**. Until you confirm, you can discard the plan. **Replace roster** replaces the staged list. After adding an encounter, combat undo leaves the new NPC records available to the DM.

Open [Random encounters](http://127.0.0.1:4173/#builder/encounters) or **Build → Random encounters**. Choose **Woodlands**, **Roads**, **Towns**, **Frontiers** or **Ruins**. **Roll encounter** picks a matching scene using your current search and size filters. For a Discord roll, use the die printed on the cards and pick the matching number. All 20 encounters use a d20, and a single setting with four matches uses a d4. In-app rolls cycle through all matches before repeating. Changing the filters starts a new cycle. You can also pick any card directly.

Review the **DM prompt** and choose **Create map** to save an editable copy. An encounter starts at its listed size. In the editor, click the book-and-key icon in the top toolbar to read the prompt and choose **Edit** to change the private note on the base terrain. Player view omits private notes and unrevealed NPCs.

When there are no saved maps, **The Copper Lantern** opens as a preview. Looking around does not change your campaign. **Save example**, editing the layout, or using a sample NPC saves the tavern with its six people. Choose **Map library → Blank canvas** to start from scratch.

### Drawing and furnishing

- Each floor is 10–512 squares per side at five feet per square. The library enforces each map’s minimum dimensions. Use **Map settings** beside the map name to expand the floor area, rename the map or change its linked location.
- **Build** contains indoor materials and six furnished room kits. **Room** fills the rectangle to its walls. **Floor** creates a surface without walls. **Oval** and **Freehand** make shaped terrain. Trace an area and release to close the outline. Drag **Wall** at any angle, or hold Shift for horizontal or vertical walls. Place doors, windows and labels individually.
- Choose **Fill**, pick a material and click inside a room, a floor or a loop of walls joined at their endpoints. Furniture stays in place. You can also select a room and change the material in its inspector or click a swatch in **Build**. **Fill map background** covers the current level underneath the layout. Change or clear it in **Terrain → Ground**. Undo with **Ctrl Z**.
- **Terrain** has 80 outdoor materials, including forest floor, cobblestone, pine needles, autumn leaves, sand, water and marsh. Choose **Ground** and click a swatch to fill this level. **Brush** paints a patch by tapping or dragging. Its shape menu also offers rectangles, ovals and freehand areas.
- If a large outdoor room was drawn with an earlier version, it now appears behind indoor flooring. **Terrain → Ground** can repaint a plain, unlocked outdoor room that spans most of the level. **Convert to ground** makes that surface borderless and extends it to the map edges. Conversion is optional and undoable.
- **Path** (**P**) draws roads and trails. Choose a material, set the width in squares and drag. Use **Straight** or hold Shift for straight sections. Press Esc and select a stroke to change its width, material or edge. Choose a verge, kerb, wheel tracks, railway, rope or runes. Ground sits beneath painted terrain, paths run over terrain, and indoor floors cover them all in both DM and player views.
- **Furnish** has 2,270 entries in 89 categories, including 34 adjustable ambient effects. Search by object or tag, choose a category, or star favorites. Drag an object onto the map once, or click it and then click the map repeatedly. Press **R** to rotate, then **Esc** or right-click when finished. Use **Browse decorations** to filter by culture, city, biome, trade, district or lighting. The full guide covers surface snapping, fine rotation and group placement.
- Select an object to move, lock, duplicate, flip, resize, hide or remove it. Drag the corner to resize a single object. Hold Alt to stretch a prop. **Edit** opens dimensions, rotation and a private note. The list button at the end of the drawing toolbar finds objects and people by name.
- Select a room, then **Select room & contents** to include objects whose centers are within it. You can also Shift-click individual objects or Shift-drag a selection box. **Ctrl C** copies the layout. Use **Ctrl V** or **Build → Paste layout** in another room, floor or building in this campaign. The clipboard lasts for this tab and leaves out occupants and floor links.
- Use the floor selector and its **+** button to create levels. New levels can copy the current layout without people. Edit a door, staircase, ladder or trapdoor to set **Leads to**. Select it to jump to the linked floor.

### Navigation and shortcuts

| Control | Result |
| --- | --- |
| Wheel or pinch | Zoom around a point |
| Space and drag, or drag empty space | Pan |
| M | Toggle the overview. Click or drag inside it to jump across a large floor. |
| Zoom percentage / outer corners button | Fit the rooms / fit the entire floor |
| V, H, B, F, W | Select, pan, draw room, draw floor, draw wall |
| O, I, T, E | Door, window, text, eraser |
| Tab over the map | Cycle through overlapping objects |
| Arrow keys / Shift and arrow keys | Nudge by a quarter square / a full square |
| Ctrl D, Delete | Duplicate the selected layout, remove unlocked objects |
| Ctrl Z, Ctrl Y | Undo and redo up to 60 layout edits on the current floor |

Changes save locally. Switching floors or reopening the tab starts a new undo history. Undoing placements and removing tokens leave codex records intact. Deleting a building also leaves its people in the codex.

### People and the player display

**NPCs in play** is a DM-only list in the main sidebar, the builder and the session controls. It includes NPCs with map tokens, combat turns, reinforcement slots or assigned locations. The current floor comes first. Click a name to find the token and inspect it, or use the **+** count to choose among several placements. Locating a token leaves hidden layers and the players' published scene alone. With **Follow DM** on, the camera jump stays private until you pan or reset the view. **Scheduled** and **Assigned** point to the location where you expect to find an NPC.

Click **NPCs in play** to search by name, role, map or floor. Filter to **This floor**, **On maps**, **Combat**, **Assigned** or **All NPCs**. In the builder, an NPC without a location can be placed directly from this list.

**People** lists your existing NPCs, party members including Beyond imports, and 16 original NPC presets. Place a preset to create an independent, editable NPC. Use an existing person to move their token on that floor. Click a token to inspect HP, armor class, speed, initiative, passive Perception and any recorded abilities, skills, saves and traits. The pencil edits the record. Use **Combat** to start tracking a participant. The inspector shows current HP and conditions from the encounter.

The **eye** in a private character's inspector lets you share their name, built-in portrait and description. Once shared, a separate eye on the token can hide a specific placement. Player view excludes custom portrait uploads, stats, private notes and unshared people. Building and floor names, visible labels and visible furnishings are public on the displayed floor. Hiding a room alone hides the floor surface and its walls. **Select room & contents** before hiding a furnished area.

Preview **Player view** before using **Present**. A separate window receives only the chosen floor and updates to it. You can work on another floor privately while presenting. Stop presenting before switching the shared floor. Use a separate display for players and keep control of the DM computer.

## Create or level a character

DMs open **Characters → Create character**. An invited player without a sheet can choose **Character → Create character**. Saving assigns that character to their seat. **Quick add** still opens the short manual form. For a character already in play, open the sheet and choose **Manage** beside the name. You can do this in the separate sheet window too.

Enter a name and select the portrait to choose a picture. Use **Back**, **Next**, or any step in the top bar. The preview updates as you make choices. **Fill open choices** offers a starting build, including any unclaimed equipment packs. You can undo it or change the selections. Changes stay in your draft until you save.

| Step | What you can do |
|---|---|
| Settings | Choose milestones or XP, fixed or rolled HP, full or half Hit Dice recovery, homebrew, prerequisites, carrying rules and sheet preferences. |
| 1. Class | Select a class and level. Expand features to choose skills, mastery, fighting style, subclass, feats and other options. Under **Spells**, search the class list by school, name or level. Wizards learn spells before preparing them. **Manage HP** shows the dice, modifiers and override. Use **Add another class** for multiclassing. |
| 2. Background | Choose training, replacements for duplicate skills, starting ability bonuses, origin feat and personal history. |
| 3. Species | Set size, ancestry or lineage options, innate magic, languages and traits. |
| 4. Abilities | Use the standard array, 27-point buy, manual scores or sets of six rolls. Expand a score to see its sources and set a modifier or override. |
| 5. Equipment | Take starting equipment or gold. Search the catalog, buy with sheet coins, add a gift for free, edit quantities and equip items. The campaign treasury is separate. |
| What’s next | Check totals, open an unfinished choice, print a summary or save to the sheet. |

To level up, use the level selector or **+** beside the class. In XP mode, enter XP in **Settings** first. Review new features, spells and HP, then select **Review & save → Save character**. Removing a class or lowering a level requires confirmation. You can discard invalid selections before saving. Existing damage and spent resources carry over. A linked combatant follows changes to base AC and maximum HP when the DM has left those values unchanged. The tracker keeps temporary overrides. Other players cannot edit your character. If another window saves conflicting changes, reopen Manage to review them.

The catalog includes 14 class names and 27 class progressions. The 12 core classes and Artificer have separate earlier and revised versions. [Blood Hunter](https://www.dndbeyond.com/classes/357975-blood-hunter) uses its own progression. The library indexes 207 subclass paths, 100 species and variants, 180 backgrounds, 327 feats, 977 spell entries and 2,692 equipment and service entries, including 2,062 magic item variants. These totals distinguish editions, base weapons, armor types and other variants.

**Settings → Sources and choices** controls which options appear in the builder. Choose **Basic rules, starter adventures and free options** for a shorter list. Select the open rules, individual source groups or all sources for other tables. Filters leave existing choices and imported records intact. Choose the edition for new classes in Settings. Change an existing class beside its level. Earlier classes can opt into replacement features. **Customize your origin** lets you change inherited training.

Use **Class → Manage feats** to find bonus feats by source, type or words in the benefit. Enable **Available to me** to hide choices with unmet requirements. Pick level-up feats under their class feature. Browse backgrounds and species by source or search for a particular trait. The catalogs open on demand.

Open **Rules library** in the sidebar, or select **Library** in Manage or on the live sheet to find a rule, compare editions or build reusable homebrew. [The library guide](LIBRARY.md) covers importing options from a character, managing private and shared copies, combat effects, equipment, companions and rest rules.

Some conditional benefits need a ruling or manual adjustment at the table. Lorekeep cannot change D&D Beyond account permissions, grant subscriptions or write character changes back to Beyond.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at [https://www.dndbeyond.com/srd](https://www.dndbeyond.com/srd). The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at [https://creativecommons.org/licenses/by/4.0/legalcode](https://creativecommons.org/licenses/by/4.0/legalcode). Lorekeep reorganizes the tables, summarizes mechanics, and calculates sheet values from your selections. See [SRD sources](SRD.md) for the older rules and credits.

## Play from your character sheet

DMs open **Characters** and select a character. Players open **Character** after joining. Use **Pop out** in the top bar to keep your sheet beside the map. Resize the window, maximize it or drag it to another monitor. Allow pop-ups for Lorekeep if your browser asks. The original window stays usable. Each player can open only their own sheet.

- Type a number between **Heal** and **Damage**, then choose the effect. A blank amount counts as one. Damage uses temporary HP first. To correct a value, type directly in **Current** or **Temp** and press Enter or click away. Set maximum HP in **Edit sheet**. During shared combat, HP changes go to the live combatant.
- Open **Actions** or **Spells**. Click an empty spell slot to spend one, or a filled slot to restore one. Set the maximum slots for each level in **Edit sheet → Spellcasting & spellbook**. Track limited-use features and inspiration directly on the sheet too.
- Select **Cast** beside a levelled spell and choose an eligible slot, innate use, invocation or ritual. The dice button spends that resource and rolls its effect. Use the plain button to roll elsewhere. A Wizard can use an unprepared ritual from their spellbook. **Spells → Manage spells** opens your class list.
- A green **A** or red **D** beside a skill, saving throw or initiative shows advantage or disadvantage. Click the label to see the source, make a one-time roll or choose a default. Conditional effects such as Powerful Build apply only when you choose them. Automatic rolls cancel opposing effects.
- On a **Short rest**, roll a Hit Die or enter its face from Discord. Lorekeep adds Constitution and previews healing. Undo individual dice or turn off automatic healing before confirming. Pact Magic and eligible class features recover separately. Wizards, Circle of the Land Druids and Sorcerers can save optional recovery for another rest.
- **Long rest** restores HP, spell slots, tracked uses and all or half of the Hit Dice. It clears temporary HP and death saves and reduces exhaustion by one. Click the HP maximum to set a temporary limit and choose when to reset it in the rest preview. Both rests end concentration for this character.
- **Inventory → Browse equipment** lets you add an award or pay a listed price from your character’s purse. Select a magic item to see its required attunement, available effects and charges. **Extras → Add creature** tracks familiars, mounts, companions, summons and Wild Shape.
- Select the style button beside **Manage** to choose a palette, portrait frame, backdrop and dice finish. Select the moon or sun in the top bar to switch sheet themes. The sheet theme follows this device. Each character has 40 choices each for palette, frame, backdrop and dice finish. Search by name or apply one of 20 matching sets.
- Click the portrait to upload a PNG, JPEG or WebP from your device. Lorekeep stores a smaller copy with the campaign. It takes priority over future Beyond updates. Select the default portrait in the same menu to switch back.
- Use **Extras** for PDF refresh and the DM's notes and relationships. A shared table never grants players access to DM notes.

### Find your character's background

Select the background beside your character’s class or open **Background**. Click the origin name for its feature, training and starting equipment when available. **Characteristics** shows the personal traits, ideals, bonds and flaws you chose. **Appearance** and **Backstory** open the longer sections. Backstory and **Notes** share the same text.

Already linked a character? Use **Sync now** or let the next automatic refresh add available details. Click the background in the import preview to review its name under **Story**. If your local background differs, expand **Compare** to restore just that field. Beyond sometimes leaves personal fields empty. Click an empty section and choose **Edit** to fill it in locally. **Manage background** opens the builder.

Players and DMs can read and edit the assigned character’s background. The DM’s separate **Handout background** setting controls access to campaign handouts. An import leaves that setting alone.

### Inspect a rule or update a note

Select a name to open the details panel beside the sheet. For example, **Actions → Unarmed Strike** shows the character’s attack modifier, damage, reach and save DC, with separate explanations for damage, grappling and shoving. Selecting the number still rolls immediately. A skill or saving throw opens its roll options. Use the panel’s back button to return from a related entry.

Open **Notes** and select a section to read or edit it. These notes are visible to the assigned player and DMs. Keep secrets in the separate DM notes. If someone changes the same section while you type, you can review their edit before saving.

### Manage personal money

Under **Inventory**, click the coin balance. Enter whole amounts of platinum, gold, electrum, silver or copper and select **Add** or **Remove**. With **Make change** on, the sheet can spend a larger coin and return the difference. **Clear** resets the input boxes and leaves the balance alone.

In the panel’s **Settings**, choose whether coins count toward encumbrance. Enable **Keep coins in containers** to move coins between your purse and bags. Removing a bag returns its coins to the purse. Under **Lifestyle expenses**, choose a lifestyle and number of days. Only **Pay** spends money. Your campaign treasury is separate.

### Customize an attack, item or spell

Open **Actions → Manage custom** to create a weapon, item, spell or action. Click a name in **Actions**, **Spells**, **Inventory** or **Features & traits**, then select **Customize** in the details panel. For a renamed weapon, leave its original type in **Base item**. Change the name, range, damage dice, mastery and notes as needed.

Select **Show in Attacks** to give an entry a roll button or save DC in the attack list. Clear it to leave the entry in its original tab. Use **Calculate to hit** for a modifier based on the chosen ability, proficiency and an optional bonus, or choose **Manual** to set a fixed number. For a feature that has limited uses, set its maximum, uses spent and recovery rule.

For a wand or another charged item, set **Maximum charges** and **Charges spent** under **Customize**. Choose **Spend charge** or **Restore charge** in the details panel during play. Use the item’s recharge rule to decide when to restore charges.

For conditional damage, put dice such as **2d8+4** and **1d8** in the notes. Click each underlined roll when the effect applies. Your usual damage button keeps its original formula.

The assigned player and DMs see saved changes in their open sheets. If a connection blocks live updates, Lorekeep refreshes periodically. If someone else changed the same entry while you were editing, reopen it to see their changes before saving.

## Use D&D Beyond

**DMs** can choose **Import character** near the top of the sidebar. **Players** can open **Character → Import character** after joining. For an existing hero, open the sheet and choose **Link Beyond**. Paste the public character URL or enter an ID and select **Load sheet**. Review the values and save. Older bookmark links stay inactive until you load and save them.

The host reads the public character using its numeric ID. No Beyond password, session cookie, share code or extra account is needed. The [character service is unofficial](https://www.dndbeyond.com/forums/d-d-beyond-general/general-discussion/192944-api-questions) and may change or refuse access. If you prefer to keep the sheet private, use a PDF or a manual character. The last saved sheet stays usable when Beyond is offline.

The link imports the fields Beyond makes available for that character. These can include the portrait, backstory, traits, organizations, allies, enemies, possessions, other notes, equipment containers, item details, coin, lifestyle, features, conditions, companions, spells and custom attacks. Check **Background**, **Notes** and **Inventory** after your first sync. A public link cannot retrieve sections withheld by Beyond. Spells that only require a saving throw stay under **Spells** unless explicitly added to **Attacks**. A customized weapon and its attack share an entry, so renaming it updates both tabs.

While the host is running, linked characters refresh about every two minutes. Very large libraries rotate in batches of 30. Select **Sync now** to review changes immediately. Local changes take priority when a value differs from the last import. **Use Beyond values for edited fields** lets you review the source values again before saving. Local-only items and personal notes stay in place. Open **Edit → D&D Beyond · Manage sync** to pause automatic updates or clear the link to disconnect. Lorekeep never writes back to D&D Beyond.

Open **Review notes & traits** to see the sections Beyond supplied. If a section has a local edit, expand **Compare** and choose **Use this note from Beyond** to replace just that section. You can undo that choice before saving. To keep the current local version, leave it alone. A warning identifies lists or text fields that hit a sheet limit.

Use the shortcuts across the editor to reach stats, skills and saving throws, attacks, spells and slots, equipment, coins, features, training and personal history. Check bonuses on homebrew or conditional abilities after importing. The combat tracker controls active turns and HP in combat. Personal equipment and coins stay separate from market transactions. Only DMs manage handout permissions. Sheet details are for the assigned player and DMs.

### PDF import

DMs can choose **Characters → Import Beyond PDF**. Get a fresh fillable export through [Manage → Export to PDF on D&D Beyond](https://dndbeyond-support.wizards.com/hc/en-us/articles/7747238449556-Export-Sheet).

Players can open **Character → Import Beyond PDF** after joining. For an assigned character, use **Refresh from PDF** instead. Both sides can review individual attacks and correct their hit bonus, save DC, damage, range and notes. If a sheet uses unusual field names or an unsupported damage combination, use **Edit sheet → Add attack** to enter it manually.

Lorekeep reads PDF form fields locally. It offers a review before saving the name, player, species, class and level, AC, maximum HP, initiative modifier, Passive Perception, speed, proficiency bonus and six ability scores. When present, it can also read fillable note and background fields, identity, proficiencies, languages, defenses, spellcasting values and coins. Check the values because field names differ between exports. Scans and flattened text lack the named fields this importer uses. You can fill fields manually and link the original sheet even without a PDF. Uploaded sheet PDFs are not kept. Portraits added separately are stored locally.

**Refresh from PDF** on an existing character updates that record. Missing fields keep their old values. PDF imports are snapshots. Refresh after leveling up or connect a public link to enable sync. Combatants already in an encounter keep their current values.

## Dice tray

Open **Dice tray** in the DM sidebar, press **D**, or select **Dice** on a player's device. Tap a die to throw it or enter a formula and press **Roll dice**. Select advantage or disadvantage for one d20. Click a recent roll to roll again. The tray displays up to 20 dice at once and counts every die in the total.

On a character sheet, click **+7** under **Hit / DC** to roll **1d20+7**. Click **2d6+4** for damage. Fixed amounts and save DCs stay fixed. Click an ability for its basic check or **Initiative** for a turn roll. Hold Shift while clicking a d20 roll for advantage or Alt for disadvantage.

Rolls are private to the current session. A player can share a result with the party journal, copy it for Discord or choose **Roll here** on a formula request and review the total before submitting it to the DM.

## Play together

Open [Play together](http://127.0.0.1:4173/#players) in the campaign you want to run. Guest access starts closed. Keep the local server running for the whole session.

1. Select the starting map or floor, or leave the map hidden. Check artwork, floor names and labels for spoilers. Optionally enable combat updates and paste a Discord dice channel link.
2. For friends elsewhere, choose **Host Online**. Wait for **Your table is online**. For a local preview, LAN or your own HTTPS proxy, select the connection under **Local network or existing proxy** and use **Open table**. Direct HTTP has no transport encryption of its own.
3. Click **Copy code**. Send the same code to your group privately. In the Windows app, friends choose **Join game**, enter the code and their display name, then click **Request to join**. Open **Review**, compare the four digits with your friend and choose a saved seat or a new **Player**, **Spectator** or **Dungeon Master** role. Assign a character or let a player create or import their own. Click **Approve & join**.
4. Players can link a Beyond sheet by URL or ID, review a PDF import, or type their stats. Only reviewed values go to the host. A link opens the original sheet and a fresh PDF updates stats. Save changes to the full sheet on Beyond separately.
5. During play, choose the map name and **Share with players**, or a saved building name and **Share this floor**. Players follow updates automatically. Under **Play together**, select a member to change their role, reassign their character, issue a replacement link or remove access. A replacement link signs the previous session out.
6. **Close table** ends all guest sessions. Sessions also expire after 12 hours. **Remember this seat** keeps a player or spectator assignment for next time. Reopen the table and share the new code. Guest credentials, co-DM authority and live presentation settings expire. See the [multiplayer guide](TABLE-EXPANSION.md).

**Group codes** last 15 minutes. **New code** and **Lock** cancel pending requests. Friends you approved keep their seats. Players can close the guest window or quit the app and use **Join game → Rejoin last table** during an active session. Use **Sign out** to end that session. **Forget shortcut** hides the shortcut on this computer.

**Personal invitations** still work. Choose **Invite**, assign a name and role, and share the link privately with one friend. The first person to use the link in **Join game** or select **Join table** in a browser gets the assigned seat. Links expire after 15 minutes or one use.

### What friends can see

**Private NPC names.** As a player, tap a visible NPC token or open a shared NPC in the Codex. Enter a name or nickname in **My private name tag** and choose **Save name**. Use the same card to edit or remove it. Your label follows the visible token and works in Codex search. Everyone else keeps their own view. Names are saved in this app or browser for this seat, campaign and server address. They stay out of the campaign backup. Clearing site data, switching browsers or joining under a different seat leaves those names behind.

- **Spectators** can observe the shared scene, public entries and turns. They have no character controls or private player handouts.
- **Players** can update their own sheet and search shared names and descriptions. They receive only the published scene. With combat sharing enabled they see shared turns and their own combat stats, including current HP. Meeting an NPC never unlocks its stats. A shared NPC can appear by name and public description and as a token on a shared floor. Keep spoilers out of public descriptions. NPC stat blocks, DM notes, hidden NPCs, other players' sheets and other campaigns stay private.
- **Dungeon Masters** can see secrets, edit the hosted campaign, share scenes and run combat. Give this role only to trusted friends. Demoting or removing someone cuts off future access. It cannot retract information they already saw or saved.
- **The host** manages invitations and roles. Library management, backups, settings, the local assistant and MCP remain private. Keep the host computer and its browser separate from player devices.

### Friends joining from home

**Host Online** uses a [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Friends can use the Windows app from home without a VPN. Cloudflare handles the HTTPS connection to a temporary guest address. Only the guest server is forwarded, on a dedicated loopback port. Each person needs the host’s approval or a personal invitation to access the campaign. Share codes and links privately. Keep the host running, then choose **Close table** to stop forwarding and revoke invitations and sessions. The table stays closed when Lorekeep restarts.

The address changes on each launch. Choose the remembered seat when reviewing a new request or use **Members → New invitation**. For a portable copy of private labels, players can use **Codex → My private NPC names → Download names** before you close, then **Restore names** on the fresh link. The readable file stays on the player's device. Restoring requires the same campaign and remembered seat and preserves current names.

The Windows x64 helper lives in `tools/cloudflared.exe`. To set up a fresh copy or repair it, run `npm run setup:online` on the host. Lorekeep checks the SHA-256 from the [pinned Cloudflare release](https://github.com/cloudflare/cloudflared/releases/tag/2026.12.0) before launching. Quick Tunnels are temporary and have no uptime guarantee. For a stable address, use your own HTTPS proxy.

A private LAN address only works for friends who can reach that network. If your group already shares a private VPN, choose its address in the connection menu. Another option is **HTTPS via reverse proxy**. For example, with Tailscale installed and your friends authorized on your private network, run `tailscale serve http://127.0.0.1:4174` in PowerShell, paste the printed HTTPS origin into Lorekeep and keep the command open while you play. See [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) for setup. Close the table and stop the command with Ctrl+C afterward.

Only proxy the guest listener on **4174** (or your configured `LOREKEEP_GUEST_PORT`). Never forward or proxy the private host on **4173**. Keep the HTTPS origin dedicated to the guest app and preserve the browser's Origin header. The manual proxy option leaves network setup to you.

### Dice in Discord

Players can open the linked dice channel and copy an [Avrae command](https://avrae.readthedocs.io/en/stable/cheatsheets/get_started.html) such as `!roll 1d20+3` or `!check perception`. For character commands, import the appropriate sheet into Avrae first. See [Avrae's D&D Beyond integration](https://avrae.readthedocs.io/en/latest/ddb.html) for account linking. Players can paste a result or enter a total. A DM reviews it and can apply accepted initiative separately. The [optional Discord reader](DISCORD.md) imports recent dice results from one configured channel on host request. Lorekeep never posts to Discord.

## Living world, trade and atmosphere

The calendar supports monthly, seasonal and annual festivals. Set each atlas region to temperate, coastal, alpine, tropical or arid for its forecasts. Travel can change the active region. Manual weather takes precedence.

The campaign clock advances when a DM advances time, rests with the clock or applies a journey. In **Travel**, choose terrain, pace and transport. Turn on **Advance on move** to apply confirmed atlas travel automatically. Lighting can follow the clock, or the DM can use **Night** manually. Check the forecasts and review rest stops before applying a long journey.

Use **People** to record schedules, allegiances and memories. **Factions** tracks standing and warrants for factions and kingdoms. In **Events**, schedule deadlines and consequences for quests, weather and reputation. A DM decides whether to apply a due event. These records remain private.

The **Treasury** keeps each pack, the party purse, loot containers and shop stock separate from Beyond character data. Seed shops, tavern menus or loot, or add your own items and recipes. Replenish stock manually. When editing a shop you can use the current reputation to set its prices. To update prices and restock over time, configure a merchant in **World simulation → Shops**. Open a shop or loot container only when it should be visible in the player's **Market**. Review requests and the transaction ledger as the DM.

Select a chest, crate, bar or merchant token on a saved map to set up or reopen its Treasury record. The link starts private. Use the return button to go back to the same floor.

In **Atmosphere**, choose from nine paintings and eleven locally synthesized soundscapes. Preview the card privately, then share a card or apply just sound and weather to the campaign. Cards appear when players view the published map. Each listener opts in to audio, adjusts volume and can pause animated weather. **End scene** withdraws the card and stops the soundscape.

## At the table

**Build encounter** suggests combinations from the bestiary using raw XP. Check the group against the party's actual resources. Use the map combat tray to center the active token, edit initiative, apply damage or healing and step through turns. Shared initiative excludes concealed turns and NPCs outside the player's view on a published floor. Temporary HP absorbs damage first. Linked characters carry their remaining HP and resources out of initiative. Review concentration, conditions, exhaustion and death saves in the combatant editor. Short-rest healing is manual.

**Ruler and spell areas** uses five feet per square. Drag to measure or aim, or click to place a circle, cube or ping. A preview stays on your screen. **Share area** puts one marker on that floor for players who can see the origin. Remove it when the effect ends.

**Movement range** highlights reachable squares for the active turn. Choose a tile to preview the route, then confirm the move. Each orthogonal or diagonal step costs five feet. Amber squares cost ten. The route accounts for walls, closed doors and surface layers. Set furniture collision in **Object rules**. The DM handles special movement. Enabling **Movement limit** enforces the remaining speed across token drags. See the [encounter guide](BATTLE-EXPANSION.md) for DM overrides, cover, actions, lasting areas and Discord reviews. Adjust the speed, feet used or terrain rule in **Movement settings**. The counter resets with a new round.

- **Combat tracker** · Add characters or NPCs from the codex or enter a combatant directly. Enter initiative or roll it for an existing character. The tracker sorts by initiative, tracks turns and rounds, and records HP, AC and conditions. Use the minus and plus buttons for damage and healing. Use **D** to open the dice roller outside an input.
- **DM screen** · Review private clues, party members, active quests, quick notes and upcoming sessions.
- **Player view** · Only explicitly shared entries show their name, type and description. Visible pins also show their symbol and position on the selected map. Check the actual map image for spoilers.
- **Present** · From Player view, choose Present, put the new window on the shared display, and keep the original DM window private. The presentation stays on the selected map and receives updates to shared entries. The table window has no DM switch. Stop presenting before changing the displayed map. Use the separate window for screen sharing.

**Player view** and **Present** are display filters for the host computer. Anyone controlling that computer can open the DM workspace. Use **Play together** for friends on their own devices so the server checks their permissions.

## AI and MCP

AI is off by default. To opt in on this host, open **Settings → AI features**, check the local Codex sign-in and choose **Enable AI**. Checking the sign-in does not send a prompt. Turning AI off cancels an active request and hides AI actions. Maps, character sheets, dice, combat, DM Studio's manual tools and multiplayer all work independently of the assistant. The separate MCP connection is managed by its client.

**DM assistant** can prepare a session, improvise a character or draft a recap. Select a focus and decide whether private material belongs in the request. Review the exact excerpt, then press **Send to Codex**. This sends text to the provider through the installed, signed-in Windows Codex CLI using GPT-6.3 Astra with ultra reasoning. It can consume plan usage. The assistant does not save a response into the world automatically. Choose **Draft session** or **Draft lore** and review the entry before saving. Save useful answers before closing or refreshing the tab.

The assistant can use NPC memories, current events, weather, faction standing and the encounter in private prompts. Use a quest or NPC template to get an editable private proposal. A response can also become a location, session or lore draft. Review all proposed facts and public descriptions before sharing.

**Design a town** and **Design a dungeon** ask for a map recipe and DM brief. If the reply contains a valid recipe, **Preview in map generator** opens a covered draft. Review the name, edit the private brief and inspect each floor before saving. The local generator builds the layout. The assistant suggests parameters and story material.

For a longer conversation, open a new Codex chat in this project and ask it to use Lorekeep to list campaigns. The project-scoped MCP has 35 tools covering campaign records, floors, doors, lighting, tokens, map generation, travel, the clock, treasury, encounters, dice and DM Studio. Studio previews are private. Committed MCP changes create host checkpoints. It can run when the browser is closed. See [MCP tools and recovery](MCP.md).

## Keep a backup

To back up a personal rules list, choose **Library → Saved → Export**. A DM can choose **Shared at table → Export shared** to save the campaign’s rules list. A character keeps options already applied to the sheet. Personal bookmarks, unassigned homebrew, pending suggestions and the shared rules list live separately on the host. Export those lists before changing hosts. See [library recovery](LIBRARY.md#keep-your-copies).

**Settings → Back up now** saves all campaigns and uploaded images in `data/backups`. **Export campaign** downloads one campaign as JSON. Both include private notes and secrets. Keep a private copy outside this computer. Use **Import copy** to inspect saved data without replacing the current campaigns. The [recovery guide](MCP.md#backups-and-recovery) covers full restores.

The SQLite database is `data/campaigns.sqlite`. Uploaded maps and portraits live in `data/assets`. Bundled art lives in `public/art`. A single upload can be up to 12 MiB. The library has a 64 MiB limit for text and metadata, separate from the images. Browser imports use a 256 MiB request limit. The CLI supports larger Lorekeep backups. On conflicting saves, export the offered draft before reloading. A conflict draft can refer to local image files, so retain the assets folder.

## Development

`npm run test:adventure` and `npm run test:expansion` run two subsets of the Chrome scenarios. The full `npm run test:ui` includes them. All multiplayer scenarios use disposable local campaigns. AI and Discord integration checks use test responses.

- `npm test` runs the isolated server, MCP, privacy, import, dice, relationship and persistence tests. All AI requests in this suite are simulated.
- `npm run test:characters` runs the character and library scenarios. `npm run test:catalog` checks creation and reopening across subclass levels, origins, feats, spell assignments and equipment variants. It tests selectable options and persistence. Situational effects still depend on the rules for each option.
- `npm run test:ui` exercises the campaign tools, the builder, the bestiary, kingdoms, venue menus, art, dungeon triggers, campaign recovery, simulation, long campaigns, Studio and multiplayer sessions in Chrome with temporary databases and a simulated assistant. It expects Playwright and pdf-lib on the Node module path and Chrome installed. The PDF test builds a synthetic fillable sheet.
- `npm run test:memory` uses the same Chrome and Playwright setup with a temporary Embersea campaign. It opens the atlas, bestiary and Crownmere, scrolls the map library, edits a floor and returns to the atlas. It checks that offscreen previews are recycled and reappear on return. On Windows, `chrome` is the summed private memory of the test browser processes in MiB. The renderer and GPU figures are included in that total. The JavaScript heap is measured after garbage collection. Compare repeated runs on the same machine. Use `npm run test:memory -- --reduced` for the optional low-memory mode.
- `node tests/assistant-live.mjs` is an optional live check. It uses Codex quota and sends a fixed fictional question without opening a campaign.

The application has no build step. The server and MCP use Node built-ins. Bundled fonts, Lucide paths and PDF.js include their licenses in `public`. See [art credits and prompts](ART.md).
