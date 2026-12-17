# Lorekeep table guide · Phases 10–19

Open **Open Lorekeep.cmd** on the host. The links below use the default local address. If you have Lorekeep open during an update, save active forms and refresh the page. Your existing campaigns keep their own maps and character records. New templates create independent copies on demand.

## First game with the new tools

1. Open [Run Session](http://127.0.0.1:4173/#run). In **Prep**, add a few scenes and an alternative destination. **Start session** offers a checkpoint before play.
2. Open a saved map or [browse the five cities](http://127.0.0.1:4173/#builder/cities). Place the party from **People**. Set **Explore** to **Personal sight** and enable dim room memory if each character should keep a separate map. Check which tokens and labels are shared.
3. In [Play together](http://127.0.0.1:4173/#players), invite each friend, assign a character, and publish the intended floor. Select **Preview as player** for each seat. Keep this preview private, since it can include that player's clues and sheet.
4. Use **At table** for requests and **Timeline** to choose possible recap entries. In **Review & finish**, edit both versions. Leave publication unchecked until the title and player recap are safe to share.

## 10 · Privacy, performance and recovery

- **Settings → Checkpoints** saves one campaign, including maps, party records and private DM state. **Run Session → Save point** opens the same controls. Close that campaign's live table before restoring it. Restoration first checkpoints the outgoing version. Checkpoints share local artwork. **Settings → Back up now** makes a portable copy of the current library and images. Keep a separate backup for disk failure.
- **Travel → Undo** offers a clock rewind for an unchanged, timed leg. This restores the weather, lighting, march allowance and arrival prompts. It also checks affected patrols, fuel and dungeon timers. Uncheck rewind for a position-only correction. Lorekeep keeps up to 20 timed legs. Later changes to related state, a revived combatant or an oversized change can prevent clock rewind. Use a checkpoint for a wider correction. A rollback cannot make players forget shared information.
- **Settings → World builder → Reduce map memory** trades drawing speed for lower graphics memory. Reopen the builder to apply it. The renderer limits work to nearby sections and retires offscreen previews. The host and player clients can receive just the changed fields. A new connection or unavailable revision requires a fresh view. The complete campaign is still stored locally and trusted co-DM edits use the full hosted campaign.
- Linked containers check the character's published scene, visibility and proximity at display, request and approval. An open container with no location links is available to every assigned character. Link a chest to a map prop before opening it if approach matters.

## 11 · Building and travel

[World builder](http://127.0.0.1:4173/#builder) now has reusable furnished layouts, uploaded artwork, lockable layers, round towers and curved walls, terrain blending, scatter brushes, building variants, structure HP, roof cutaways, elevation, collision and cover. Open **Object rules** for an individual piece. Use **Map settings** to expand towards any edge.

Choose **Link to another map** on an entrance. Set a destination floor, landing point and optional return passage. **Go to** scouts the destination privately. **Take party through** moves the checked characters. For a split party, change each traveller's published scene separately. See the [building and exploration guide](BUILDER-EXPANSION.md).

## 12 · World simulation

Open [World simulation](http://127.0.0.1:4173/#simulation). **Review** previews the current time or a future interval. Check the consequences you want and confirm the clock change. Use **Automation → Configure** to opt into individual categories. Reversible atlas travel leaves simulation changes for review. Time-based dungeon rules have independent settings.

- **People** connects a [Living world](http://127.0.0.1:4173/#world) schedule to a saved floor and arrival square. The token moves when a shift is applied. Active combatants stay put. Record memories, or spread a private rumour from settlement to settlement.
- **Shops** sets opening hours, deliveries, base prices, supply, local wealth and authority. Wars and reputation affect quotes. A blockade suspends deliveries. Set restock quantities in Treasury.
- **Kingdoms** lets you add influence, view disputed areas and schedule treaties, wars, succession, transfers, surrender or faction defeat and recovery. **Justice** records offences, witnesses, fines and sentences. **Seasons** changes outdoor materials, optionally freezes open water and lets you schedule ruin or reconstruction. Check the world journal for applied changes.

## 13 · Encounters and Discord

Enable **Turn order** or **Movement limit** in **Encounter settings** to enforce player movement. Use **Effects**, **Boss**, **Reinforcements**, **Presets** and **History** in the combat tracker. Cover and encounter budgets are estimates. The DM confirms boss phases and special effects. Spell areas can persist with separate owners and timers.

[Discord rolls](http://127.0.0.1:4173/#rolls) can request saves from a group. Players copy their own Avrae commands. Review incoming results, private DC and consequences before applying damage or conditions. Optional host imports read the configured channel on request. Lorekeep sends no Discord messages. See [running encounters](BATTLE-EXPANSION.md) and [Discord setup](DISCORD.md).

## 14 · Interactive dungeons

On a saved floor, select an object and choose **Interaction**, or open **Triggers** for the floor. Pick a source, trigger and effect. Give the rule a private name and clue. The default queues detected events for the DM. **Run** manually resolves a use. A failed automatic effect waits for review. Use **Reset and arm** for a spent rule.

| To build | Set up |
| --- | --- |
| A trapped gate | Watch a plate and choose **Open passage** on a door. Watch that door with **Door opens → Raise alert**. At a chosen alarm level use **Reveal object or creature** on a hidden guard. Revealing a token also shares the character's public identity. |
| A lock or combination | Use **Use key** with an exact item name from the selected character or party pack. Optionally consume it. For **Enter combination**, give a comma-separated solution and enter one symbol at a time or the whole solution. A wrong symbol resets progress. |
| A secret compartment | Link a prop to a closed Treasury chest. Use **Search furniture → Open linked loot** and a search DC. Enter the Discord total in the interaction dialog. For a hidden wall panel, target the concealed object instead. |
| A hazard | Watch a zone or plate, choose **Apply hazard damage**, select the hazard and set HP, detection and disarm DCs. Damage is a configured effect. The DM decides how a flood, cloud or collapsing surface spreads. |
| A patrol or reset | Enter two or more x,y waypoints on separate lines. Each time check advances one step or waits at an obstruction. Alerts shorten intervals. **Repopulate after absence** records the floor's NPC starting positions and resets traps after the floor stays empty. |
| Light and story cues | Set fuel units and minutes per unit on a lamp or carried light. Use a defeated creature to lift darkness, or **Party leaves entire map** to advance the next unfinished quest objective. |

## 15 · Multiplayer and Beyond

The [multiplayer guide](TABLE-EXPANSION.md) covers spectators, remembered seats, individual scenes, camera follow, ready checks, personal pins, shared notes, introductions, restricted handouts, quest objectives and trading. Returning guests need a fresh invitation after the table closes. Co-DM grants expire.

Use the original Beyond link for the full character sheet. **Refresh from PDF** reads a fillable export locally, compares fields and lets you select changes. Live HP, conditions and resources survive. Imports are snapshots. Keep spells and quick references in Lorekeep and make permanent changes on Beyond separately.

## 16 · Run Session

The private rail works beside the atlas and local maps. Choose panels using the gear. **Prep** holds tasks, draggable scene cards and branches. Opening a scene leaves publication under DM control. **At table** combines movement, door, roll, market, dungeon and world requests with party health, reminders, bookmarks, NPC drafts and time controls.

**Timeline** keeps the latest 600 moments. Quick notes made before starting stay with the next session. Events start private. Use the eye to add a moment to the player draft. Finishing archives the timeline and statistics in the session journal. Open threads and scene plans carry forward.

## 17 · DM Studio and MCP

[DM Studio](http://127.0.0.1:4173/#studio) provides local session preparation, continuity checks, history search, NPC and political prompts, map inspection, dungeon expansion, furnishings and loot. Review a proposed change and its destination before applying. Grid reachability is an estimate. **Refine with Codex** prepares text for review before any external request. The [35-tool MCP guide](MCP.md) covers private previews, revision checks, checkpointed writes and recovery. Restoring a checkpoint affects the whole campaign, including later edits.

## 18 · Maps, props and bestiary

The [Embersea](http://127.0.0.1:4173/#embersea) connects 232 playable templates across 767 levels. The 48 additions include five cities, four settlements, civic and specialist buildings, ships, a multilevel dungeon and wilderness sites. A city has 20 addresses and 40 interior levels plus its streets. Some addresses reuse venue designs. Each saved copy is independently editable. **Furnish** has 255 pieces in 25 categories.

[Bestiary](http://127.0.0.1:4173/#bestiary) has 502 profiles. Its 60 new regional, age, corrupted, mount and companion variants use related portraits. Their statistics are optional house rules. See [sources and licensing](SRD.md).

## 19 · Long campaigns

[Estates & downtime](http://127.0.0.1:4173/#legacy) shares the campaign calendar and Treasury. Run homes, businesses and strongholds, hire followers, manage transport, gather materials, craft, harvest, hold tournaments and send in-world mail. Track languages, inscriptions, bloodlines, titles, achievements, house rules and the chronicle. Fleet travel records time and distance. Move the party on the atlas separately. See the [estate and downtime guide](LEGACY.md).
