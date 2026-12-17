# Lorekeep for Codex

Open the Lorekeep project in Codex and ask it to **use Lorekeep to list my campaigns**. A working connection returns the names, IDs, entry counts and current revision. This first check changes nothing.

Configure your MCP client to launch `node` with the absolute path to this checkout’s `mcp.mjs` as its argument and **stdio** as the transport. Use Node 24.2 or newer. Keep machine-specific paths in local configuration. The client starts the process, so the browser server can be closed. Running the command directly waits for [MCP requests on standard input](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

By default the source checkout uses its own `data/campaigns.sqlite`. To connect to a different desktop library, open **Manage campaigns → Open data folder** and set the MCP process’s `DND_DB_PATH` environment variable to the full path of the existing database there. Check the returned campaigns before editing.

## What to ask

- “Use Lorekeep to give me a DM briefing for my next game. Check open quests and the last played sessions. Call out gaps in my notes. Leave the library unchanged.”
- “Find the people linked to this location. Suggest three plausible encounters, and distinguish ideas from established facts.”
- “Save the outline we agreed on as a planned session, link the relevant entries and keep it hidden.”
- “Use only the players audience to write a recap. Omit objectives, private notes and character secrets.”
- “Find the lowest floor of the abbey and list its locked doors, return stairs and lit braziers. Leave the map unchanged.”
- “Generate a small two-level dungeon using the seed ‘North bell’. Use the crypt theme and start the entrance floor in manual fog.”
- “Estimate a 16-mile journey on horseback through the forest at normal pace. Show upcoming deadlines without moving the clock.”
- “Plan an undead encounter under 500 raw XP, with at most four opponents. Show me the options before adding anyone to initiative.”

The MCP process stores data locally and makes no external API calls. **Your MCP client receives tool results.** When using Codex, information returned to it can become part of the model conversation. For player-facing text, start a separate conversation without prior DM material. Check shared descriptions for spoilers before sharing them.

## In-app assistant

This feature starts off. The host can check the local Codex sign-in and turn it on in **Settings → AI features**. Disabling it cancels pending in-app requests. This setting is independent of the external MCP client.

The app also offers a direct, text-only request to Codex. Review the prompt before sending. This action uses your saved Codex sign-in, sends text to the provider and can consume plan usage or incur charges. It requests `gpt-6.3-astra` with `ultra` reasoning. Availability depends on your client and account. A failed request never triggers an automatic switch to a different model.

For developers, `POST /api/assistant` accepts a same-origin JSON object containing only `prompt` and returns `answer`. The route allows one request per server at a time, up to 100,000 characters and 512 KiB per request. A five-minute deadline, browser disconnect or server shutdown stops the local child process. Cancellation cannot reverse usage already incurred.

The server runs the installed Windows `codex.exe` directly in a fresh temporary folder, passes the prompt on stdin and returns only the final message from a completed [non-interactive Codex turn](https://developers.openai.com/codex/noninteractive/). It requests an ephemeral read-only session, ignores user configuration, omits project instructions and disables command tools, plugins, apps, hooks, browsing, images and subagents. The [CLI feature controls](https://developers.openai.com/codex/config-reference/) depend on the installed version and managed settings. These controls do not provide full operating-system isolation. The route rejects unexpected tool events and discards raw diagnostics. It never writes a response to the campaign database.

## Tools

Lorekeep exposes 35 tools. Use `campaignId` for every tool except `list_campaigns` and `roll_dice`. When a tool supports paging, `offset` starts at zero and `limit` defaults to 25, up to 100. Encounter suggestions default to eight.

### Campaign library

| Tool | Purpose |
| --- | --- |
| `list_campaigns` | Find a campaign ID and the library revision. |
| `campaign_context` | Get a briefing with maps, locations, NPCs, party, open quests, sessions, combat and quick notes. The DM view includes the campaign tracker and an interior index covering up to 40 buildings, 20 floors per building and 30 occupant IDs per floor. Use `get_entry` to inspect NPC stats. The overview includes up to 30 entries per category and five sessions per status. Use search for a full list. |
| `search_entries` | Search across entries. Use `type`, `query`, `offset` and `limit` to narrow or page through results. The default page holds 25 entries. |
| `get_entry` | Read one entry by `entryId`, including its location and relationships. Image bytes are omitted. |
| `create_entry` | Add an `entry` with at least a name and type. New entries start hidden. Use `maxHp` and `ac` for NPCs or characters. Use `mapId`, `x` and `y` for locations. The primary map ID is `main` and both coordinates use percentages. |
| `update_entry` | Apply `changes` to an `entryId`. Omitted fields survive. A supplied list replaces the whole list. Set both coordinates to null to remove a map pin. |
| `link_entries` | Add a relationship with a `from` ID, a `to` ID and a `label`. |
| `save_session` | Create a plan or recap and link `relatedEntryIds` in one save. Set `status` to `Planned` for prep. The default is `Played`. To finish an existing plan, use `update_entry` on its ID. |
| `roll_dice` | Roll one expression such as `d20` or `2d6 + 3` and see the individual rolls and total. |

Entry types are `location`, `npc`, `character`, `faction`, `lore`, `item`, `quest` and `session`.

For a player recap, use only `campaign_context`, `search_entries` or `get_entry` with `audience` set to `players`. The default `dm` can see hidden material. With `players`, the server filters hidden entries before searching and returns public references, types, names, descriptions and explicitly revealed quest objectives. Unintroduced NPCs use aliases, public references and first impressions. Look up an alias with the ID from the player-facing search. Locations only appear after the party has explored the terrain and a DM has revealed the pin. A location's `visible` flag alone cannot publish it. NPC stats stay out of player results. This is the common party view. Use **Play together → Preview** to inspect one individual’s knowledge. Anyone with access to the MCP process or local host can request private information.

### Local maps and exploration

These are DM tools. A change to a published floor can affect connected players immediately. Local positions use five-foot squares measured from the top left. The tool names use `planId` for a saved local map and `floorId` for a floor inside it.

| Tool | Purpose |
| --- | --- |
| `list_local_maps` | Search saved maps or floor names with `query`. Each result includes floor IDs, dimensions, occupant and light counts, and current fog rules. |
| `inspect_floor` | Read a page of objects including coordinates, hidden flags and private note excerpts. Filter by `objectId` or `kind` such as `door`, `light`, `token`, `note` or `passage`. A passage returns its `toFloor` ID. |
| `generate_map` | Save a new `town` or `dungeon` with a required `kind` and `seed`. Optional `size` accepts `small`, `medium` or `large`. Choose `sparse`, `balanced` or `dense` for `density`. Use `levels` from 1 to 5 for dungeons. The map stays unpublished and manual fog covers every floor. Set `fog` to `false` to start with open floors. Optional `staff` creates private NPC records. |
| `edit_floor_object` | Use `objectId` with `doorState` set to `open`, `closed`, `locked` or `broken`, a boolean `lit` switch or a boolean `hidden` flag. Broken doors stay passable until repaired with `closed`. Hiding a room conceals its contents. Passage links survive edits. |
| `place_token` | Set `entryId`, `x` and `y` to position an NPC or character. New tokens start hidden. Existing tokens retain visibility unless specified, and positions on other floors stay intact. Character settings `visionRadius`, `darkvision` and `lightRadius` take 1–36 squares. Pass `null` to clear an override. |
| `set_floor_exploration` | Set `mode` to `open`, `manual`, `party` or `individual`. Set `radius` to 1–36 squares. Optional `area` takes integer `x`, `y`, `w`, `h` and an `action` of `reveal`, `cover` or `restore`. |

Set `movement` to `dm` for DM control, `ask` for approval or `free` for direct movement by assigned players. Leaving approval mode clears pending requests. Use the builder’s **Explore** panel to handle individual requests. A player needs a shared, visible and unlocked character token on the published floor. With personal sight, unassigned players and presentation windows see only manual reveals.

Set `nightSight` to `true` in `set_floor_exploration` to require light beyond adjacent squares in party or personal sight. Visible lamps and carried lights illuminate areas in line of sight. Darkvision helps its owner see in darkness. This rule is independent of the campaign’s day and night colours.

### World, treasury and combat

| DM tool | Purpose |
| --- | --- |
| `world_briefing` | Inspect the clock, weather, travel settings, standings, warrants, pending events and recent journal. Paging applies separately to standings, warrants and pending events. |
| `estimate_travel` | Preview a trip using `miles` or the latest two explored points on an atlas `mapId`. Optional `terrain`, `pace` and `mount` override the current settings for this estimate. The clock stays put. |
| `set_world` | Advance by `advanceMinutes` or set `time` in 24-hour HH:MM format and an optional `date` with `year`, `month` (1–12) and `day` (1–30). Set `weather`, `dailyWeather`, `clockLighting` or `night` independently. A manual lighting override lasts until the clock advances if automatic lighting is enabled. Due events wait for a DM decision. |
| `inspect_treasury` | Browse accounts, coin balances, pending request count and recent transactions. Supply `accountId`, such as `party`, for inventory and private item details. Balances and prices use copper pieces. |
| `plan_encounter` | Suggest groups up to a raw XP `budget`. Optionally supply a bestiary `query`, `maxCreatures` or a mixed `creatures` list of `key` and `count` pairs. Check party resources, terrain and action economy before deciding how difficult an encounter will be. |
| `add_encounter` | Roll initiative for existing `entryIds` with HP and AC and/or up to 20 private bestiary creatures. The `budget` is required for new creatures and applies to those creatures alone. Existing combatants stay in initiative. |
| `manage_combat` | Set `action` to `next`, `previous`, `set_turn` or `update`. The last two need a combatant `actorId` from `campaign_context`. For updates, `changes` accepts `hpDelta`, `temporary`, `exhaustion`, `initiative`, `concealed`, `focus`, `success`, `failure` and a replacement `conditions` list. Damage consumes temporary HP first. |

### DM Studio

Open **DM Studio** on the host. Session prep, People & politics, Maps & loot and Continuity run locally. **Refine with Codex** places a private draft in the assistant for review. Review the selected context and the request before sending. A model suggestion can fill purpose, wealth, treasure theme, a proposed floor name, a promise or a standing change. Choose the destination in Studio and review the generated changes before applying them. Assistant entry drafts and generated maps also save checkpoints on approval.

The following tools use private DM data. They are unavailable to player-facing requests.

| Read | Purpose |
| --- | --- |
| `inspect_continuity` | Find conflicting quest status, broken references, duplicate names, stale plans, expired deadlines, NPC conflicts and unresolved promises. Filter with `query`. Text matches are suggestions for review. |
| `campaign_history` | Search sessions, play logs, memories, notes, world events and records by `query` or linked `entryId`. Results include source excerpts. Real session dates and fantasy calendar dates are separate. |
| `prepare_session` | Supply a `goal`, `entryId`, `locationId` and 15–720 `minutes` to build a scene plan with linked records, contacts and deadlines. The Studio can save a private planned session. |
| `suggest_scene_encounter` | Consider the location, hour, weather, HP, levels and remaining ability percentage (`reserves`). Choose `easy`, `standard` or `hard`. XP is an estimate. |
| `improvise_npc` | Use `npcId` and an optional `question` to rehearse a line from personal memories, activity, voice and party standing. Review for secrets before speaking. |
| `inspect_map_connectivity` | Choose `planId` and `floorId`. Check door alignment, exits, bounds and routes from edges or stairs. The grid estimate assumes open doors. Check narrow, elevated or intentionally sealed areas by hand. |
| `simulate_politics` | Choose a `groupKey` from `world_briefing`, a nonzero `delta` between −100 and 100 and an optional `reason`. Inspect standing, prices and contact reactions before changing anything. |

These five actions always generate a **preview**. Each takes a campaign ID and revision. Approve with `apply_preview`.

| Action | Proposed change |
| --- | --- |
| `extend_dungeon` | Add a connected floor with manual fog and a hidden stair on the source `planId` and `floorId`. Existing objects stay in place. The extension reuses room dimensions, materials and door width. |
| `furnish_building` | Fit pieces in empty rooms on that floor, optionally one `roomId`. Select a `purpose` of home, tavern, study, workshop or shrine, and `wealth` of modest, comfortable or lavish. Furniture on a published floor may be visible once approved. |
| `generate_loot` | Roll a closed chest for a location and difficulty. Optional `theme` values are road, tide, crypt, court and wild. Omit it to infer a theme. Approval preserves the exact items and amount. |
| `record_promise` | Create a private quest tagged Promise or Loose end using `name` and `body`. Optionally link a source `entryId`. Close it in the quest editor when fulfilled. |
| `apply_consequences` | Preview the standing changes from `simulate_politics` using the same inputs. Alliances, trade, rivalries and war affect related kingdoms. |

### Saving from Codex

For existing write tools, use `"preview": true` to review first. Omitting that flag on those tools retains immediate saves for existing clients. A preview returns a summary, changed paths and a `previewId` without advancing the library revision. Large previews abbreviate the path list and sample text. Review the affected records as needed. After approval, call `apply_preview` with the same `campaignId` and `revision` plus the returned `previewId`. Rerunning the original tool can reroll results.

The local process holds up to eight proposals totalling 32 MiB for 15 minutes. A restart, another save or passing those limits can invalidate a proposal. Get the new revision and preview again if needed. Committed MCP changes return a `checkpointId`. To undo, close the live table and open **DM Studio → Checkpoints** or **Settings → Checkpoints** on the host. Review the saved campaign, label and revision, then restore it. This rolls the whole campaign back to that point and keeps a checkpoint of the outgoing version. Later changes are included in that outgoing version.

Every write requires the current library `revision`. Each successful write returns the next revision. If another window or process saved first, read the latest version, review what changed and reapply only the intended edit. The server rejects stale writes.

For example, after `list_campaigns` returns the campaign ID and revision, the arguments for `save_session` could look like this. Substitute your actual values.

```json
{
  "campaignId": "my-campaign",
  "revision": 12,
  "name": "Next session",
  "status": "Planned",
  "notes": "Check the party's goals before preparing the opening scene.",
  "visible": false
}
```

There are no MCP tools for deleting records, replacing a library or running arbitrary file operations. Manage campaigns, upload images and handle backups in the app.

## Backups and recovery

The default database is `data/campaigns.sqlite`. Uploaded maps and portraits live beside it in `data/assets`. Identical uploads share a file named by its SHA-256 digest. SQLite and the MCP use small references, so editing a quest or changing a turn leaves image bytes alone. Older databases with inline images migrate on first open.

Keep the database and its assets together. Optional `DND_DB_PATH` selects a different SQLite file. Use the same absolute path in the browser server, MCP process and backup commands if you change it. Each database uses the `assets` and `backups` directories beside its file. Deleted records can leave images on disk because other campaigns and drafts may still refer to them.

The 64 MiB library limit covers text and metadata. Uploaded images use available disk space separately. The browser picker allows 12 MiB per image, and the server supports up to 48 MiB per image for older archives. A single browser save or JSON import can send up to 256 MiB, including base64 encoding. For larger full-library backups, use the restore command below. It reads embedded images one at a time.

Run these commands from the project directory.

```powershell
node lib/backups.mjs create
node lib/backups.mjs list
```

Backups contain **all campaigns and DM secrets**. Keep copies in a private location outside the project. Both a complete backup and an individual campaign export embed uploaded images in JSON. Bundled art is referenced by path, so keep the `public/art` folder with your installation. Use the app's export command or `GET /api/export/<campaignId>` for a portable campaign. The ordinary state API returns only local image references.

To restore, finish pending edits, run `list` and use the exact filename you want in place of the example below.

```powershell
node lib/backups.mjs restore "campaigns-EXAMPLE.json"
```

Restore accepts existing `campaigns-*.json` files in the `backups` folder beside the selected database. It saves the current library first, validates the incoming campaigns and replaces **all campaigns** at a new revision. Reload open windows afterward. You can undo a restore using the safety copy printed by the command.

If SQLite cannot open the original database, leave its files in place. Set `DND_DB_PATH` to a new filename in the same folder and restore there. Point both clients at the recovered file after verifying its contents.
