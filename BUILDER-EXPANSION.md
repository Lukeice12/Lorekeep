# Building and exploring local maps

## What the party remembers

In **Explore**, choose **Party sight** or **Personal sight** and turn on **Remember explored rooms in dim outline**. Walk a character into another room and check **Player view**. The first room becomes a dim sketch. A party shares one sketch. Personal sight keeps a separate sketch for each assigned character. An unassigned viewer gets no personal history.

The sketch stores a broad floor material and wall edges in five-foot cells. A diagonal wall can look stepped at this scale. Furniture, labels, lights, doors, NPCs and their current state are excluded. Changing a room outside the party’s view leaves its sketch as it was. Cover marks and hidden rooms suppress remembered cells too. **Forget all earlier views** clears prior surveys and starts again from current sight. Existing saves keep their original visibility until you opt in.

## Build a reusable wing

1. Select a room and choose **Select room & contents**. Shift-click more pieces or Shift-drag around a wing.
2. Choose **Save as prefab** and name the layout. It retains private notes, furniture and relative geometry. Tokens and passage links stay behind.
3. Open **Build → Prefabs** on another floor or map in the campaign. Choose a condition, press **Place**, then click the map. Press **R** to rotate before placing. Each copy is independently editable.

The condition selector in **Build** also applies to room kits and buildings placed on the current map. **Copy floor** creates a fresh storey. Furnished copies keep the original fittings, abandoned copies add webs and cold lights, damaged copies add breaks and rubble, and ruined copies collapse structures. Copies omit people, links and fog.

## Art, layers and terrain

**My artwork** accepts PNG and WebP files up to 12 MB for furniture, decor, terrain and tokens. The browser re-encodes each image and scales the longest side to at most 1,536 pixels. Assign token art to a person or place an image on the grid. Artwork is stored once with campaign media. Backups include it. A shared floor includes only art used by visible objects. Players with access to an image can save that whole image, so use separate pieces for secret rooms.

Open **Layers** to reorder the stack, rename or add layers, change opacity, hide an entire layer, or protect it against editing. Hidden layers leave both views. Select an object or group and open **Object rules** to assign it to a layer. **Automatic** restores normal placement.

**Scatter** paints woodland, rocks, remains or supplies in one undoable stroke. Adjust the radius, density and scale. The brush stops at 400 pieces per stroke and leaves space around existing objects. **Terrain → Brush** and **Path** have an edge blending slider.

## Structures and movement

Drag out a round tower or a curved wall in **Build**. Hold Shift to reverse the arc. Each wall segment is editable. **Select whole structure** selects the set. Arches align to nearby walls and create permanent openings. Doors and windows also align to curved wall segments. Spiral stairs accept floor links.

Use **Build** for cliffs, bridges, balconies and walkable roofs. Open **Object rules** to set elevation in feet. The movement planner and player movement check steps higher than five feet. Stairs and bridges allow a change of height. The DM can drag a token directly to adjudicate a climb or fall.

A roof disappears from the player view when a visible character is beneath it. For personal sight the assigned character controls the cutaway. Give a token the roof's elevation to keep it on top. This is a top-down cutaway. Use separate linked floors or fog for private building interiors.

Object rules also set movement blocking, sight and light blocking, cover, and structure HP. Choose the HP button to apply damage. At zero HP the structure becomes rubble and stops blocking passage. **Repair** restores it.

## Links and expansion

Select an object, choose **Link to another map**, then select a destination map and floor. Choose a named arrival object or enter coordinates. A return link on coordinates creates a portal. An occupied return link is protected. **Go to** opens the destination for the DM. **Take party through** moves the checked characters in one save, retains NPCs and offers a separate review before changing the shared scene. The return portal works the same way.

Map settings let you resize from the west or east and north or south, to 512 squares per side. Resizing from the west or north shifts the existing floor content, fog marks, memory, shared areas and incoming landing coordinates together.

## Town districts

Open a saved town on its first floor. With **Select** or **Pan** active and nothing selected, the four edges show a name for each connected district and a **+** for each open direction. Press **G** or select **Districts** for a private town map. To start from another saved map, choose **Build → Town districts**. Its first floor becomes the street.

### One street at a time

1. Select an open direction. Choose **District** for furnished streets, **Saved map** to connect an independent map or **Blank** to choose a ground material and draw your own.
2. Click a roof, choose a preview floor, try **New layout** or switch between daylight and darkness. The preview leaves the campaign clock and the shared scene alone.
3. Give the district a name. If characters are on the current street, expand **Bring characters with you** to choose who moves. **Add district** saves and opens the new map.

Each furnished district is 128 × 96 squares. The 12 layouts include 167 addresses between them. The generator uses existing furnished building designs and makes a separate editable copy at each address. It creates no NPCs.

| Districts | Places to explore |
| --- | --- |
| Market, Commercial, Artisans | A fountain fair, canal bridges, an auction hall and riverside workshops |
| Residential, Gardens, Noble | Terraced homes, a school, an island pavilion and lakeside estates |
| Docks, Military, Slums | A tidal harbour, fortified gates, watch barracks and crowded courtyards |
| Temple, Arcane, Entertainment | A lantern procession, star court, observatories, open-air theatre and taverns |

### Grow a whole city

Choose **Districts → Grow town**. **Four streets** fills up to four directions. **Full city · 3 × 3** adds the four corners too. Pick **Trade hub**, **Royal city**, **Port town** or **City of secrets** and adjust each open space. Choose **Leave open** to save space for later. A corner needs at least one adjacent street. Existing maps are fixed in the preview. The counts show only additions.

Open any outer district and repeat to grow further. North then east leads to the same place as east then north. Each street works both ways. Drag the town map to pan, use the zoom buttons and select the target icon to centre on your district. Choose a tile to browse privately, or type part of a district and building name into **Town directory** to go straight inside. New districts inherit the source map’s world location. In the Embersea atlas, search **All sites** for a linked district or address.

### Party travel and privacy

Use the edge arrows or **Shift + an arrow**. With characters on the street, choose who travels or **Open map without moving anyone**. A trip east places the selected characters at the west side of the destination. Earlier placements of those characters on the destination street are replaced. Other characters and NPCs stay in place. If there is no safe landing, clear space near that edge and retry.

The town overview and routes are DM-only. A new district has separate fog and exploration history. It follows the original street’s sight and movement settings, with **Party sight** as the default for an open map. A linked saved map keeps its own location and visibility settings. Check **Player view** before sharing. The shared scene changes only when you publish a floor.

**Districts → Detach** removes the current map from the grid and keeps the map, buildings and characters in Saved maps. To reconnect it, select an open edge and choose **Saved map**. Deleting a map through Map settings removes its floors. Other districts stay saved.

## Map library

The library has 232 playable templates plus Blank canvas. The latest 48 templates contain 308 floors, counting the furnished addresses in the new settlements. Each creation makes a new editable copy. Leave **Include editable example NPCs** unchecked for an empty cast.

| Where to look | What to try |
| --- | --- |
| **Cities** or `#builder/cities` | Explore the royal capital, fortified Ironmarch, canal city Tanglewater, the Stair of Snow or underground Goldroot Below. Each street plan has 20 addresses and 40 linked interior floors. Click a roof in the preview or double-click it in the editor. |
| **Towns** | Ternhook, Sable Cut, Pioneer Bank and Amberfield have four working interiors each. Search for fishing, mining, frontier or farming. |
| **Interiors** | The Civic, Estates, Underworld, Sacred and Academies filters cover 20 new two-storey venues. Try the Court of Black Ink, the opera, the bathhouse, the pilgrim shrine or the Cloudwright Academy. Open DM notes to find a lead. |
| **Wilderness** and **Coasts** | Follow crossings in the swamp, canyon, glacier, caldera, jungle and desert. Find floating islands, the Folded Sky, an enchanted forest and the Aurora Reef. |
| **Coasts** | Board the three-deck White Wing or four-deck High Tide. Explore the naval port, underwater archive or pirate inlet. |
| **Dungeons** | Set the minimum depth to eight to find Eight Cities Below. Search for abandoned city, ancient machines or living caverns for three shorter expeditions. Follow a passage in the preview to see its destination. |

Settlements combine new venues and existing homes, inns, shops and guilds. Each address has its own objects, people and links. The gallery builds just the street for a city thumbnail and loads furnished floors when you open the full preview. Scrolling past a thumbnail releases its canvas.

**Furnish** has 255 pieces. The new **Trades & institutions**, **Luxury furnishings** and **Everyday clutter** groups each contain 12 original overhead drawings. Search for a trade or use the shelf to add equipment, furnishings and small details independently.

## Checks

Run `node --test tests/builder-expansion.test.mjs tests/atlas-expansion.test.mjs` for geometry, memory, privacy, persistence, passage reachability and artwork coverage. Run `node tests/builder-expansion-browser.mjs` with Playwright available on the Node module path and Chrome installed. Database checks use temporary files.
