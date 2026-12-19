# Lorekeep development log

This is the project handoff for the private Windows release following 0.1.11. Entries record what has actually been checked. Source code, test output and signed releases are authoritative for the version in use. Keep credentials, names of private campaigns, character data, screenshots of accounts and source-book exports out of this log.

## 18 December 2026 · Private access

- The source repository and the existing download repository are private. Anonymous requests for the download repository and the previous installer returned HTTP 404. The download repository contains the installer instructions, with a matching pinned commit in the release script.
- Publishing checks the visibility of both repositories. The Windows updater uses GitHub access for the download repository and separate per-user Windows encryption for an optional read token. It validates release signatures and does not send GitHub credentials to redirected asset hosts.
- Version 0.1.11 used the public endpoint. A one-time upgrade is needed for those installations. The new installer and automatic private update path still need final release checks.

## 18 December 2026 · Character creation and imports

- Compared the signed-in builder and library against Lorekeep without removing or changing any characters. The account showed eight titles for both Owned and Owned plus Shared. The signed-in class chooser showed 25 choices. The background and species pickers showed 11 named backgrounds plus custom, and 31 species choices. Checked visible feat and spell lists for an existing character as well.
- All 1,829 equipment rows visible in that account's picker matched a Lorekeep entry by name and edition after alias and variant corrections. This checks coverage of the accessible rows. It cannot certify every item effect or entitlements on someone else's account.
- Added separate 2014 and revised progression, spell permissions, class resources and starting equipment. Checked the original handbook's 361 spell names and class lists against Wizards' spell index. Full open rules are available on demand for 319 earlier and 339 revised spells. Added source selection, flexible origin training, custom backgrounds, optional class features, 42 original handbook feats and separate subclass unlocks.
- Added the earlier Artificer and four original specialist paths. All 66 infusion choices and 56 revised plans create gear. The workbench tracks active creations. Inventory changes update the sheet and follow matching combat stats without replacing DM overrides.
- Added searchable equipment, purchases, grants, attunement, consumable and charged actions, spell storage and release. Existing imported and customized rows retain their identity and edits. The private library can save reusable sheet content, export and import personal entries and share a selected entry with a campaign. Personal shelves are held outside campaign snapshots.
- Verified 1,043 subclass and level combinations through build, projection and reopen. A run before the creature changes passed 454 Node tests. Targeted desktop and mobile browser checks covered the creator, earlier classes, workbench, armory, spell storage and library.

## 18 December 2026 · Creatures and next checks

- Added 330 revised open stat blocks alongside 334 earlier ones. Checked the revised records against the official SRD PDF and verified edition filtering, placement and combat in a browser. Generated a compact set of 171 beast forms for the creator.
- In progress at 03:58 UTC — companion cards, transformation rules, additional earlier subclasses, adventure creatures and an independent privacy review. Rerun the full suites and validate the packaged Windows app before publishing to both private repositories.

## 18 December 2026 · 04:11 UTC

- Earlier subclasses now include all 61 original paths from Xanathar’s Guide and Tasha’s Cauldron across 432 milestone builds and reopenings. Twelve shared names needed separate earlier behavior. Fixed additional grants for Shadow Magic, the Grave Domain and the Genie. The library indexes 27 class versions, 207 subclass versions, 180 backgrounds, 100 species, 327 feats, 977 spell versions and 2,692 gear or service options at this point.
- Added 42 adventure and familiar profiles, including all 10 creatures from Monstrous Compendium Vol. 1. The Bestiary now has 874 entries including 76 playable ancestry profiles. Player sessions receive an authenticated companion list, and direct access to private Bestiary modules is blocked.
- Added Extras cards, creature HP, functional Wild Shape, class companion math and spell level variants. Seven focused tests pass including stale player writes, card ownership, excess damage, both rest systems and keeping a local note through a remote creature rename.
- Separate review and fixes covered 403 vs rate limiting, sign-in fallback, catalog effects on copied items, roll modifiers surviving a linked sheet refresh and closing nested windows when a seat loses access. The review’s 114 targeted checks and 2,662 inventory-template round trips passed. Additional browser and installer testing still follows.

## 18 December 2026 · 04:20 UTC

- In Library → D&D Beyond, a player or DM can check one public sheet link or paste names from their own collection. They can choose a printing and save only selected entries. The original character, other people’s libraries and shared campaign list are unchanged. Filtered results can be saved as a group.
- Verified every indexed entry can be resolved by name, category and printing. A synthetic linked character preserved both custom spell attacks and its named greatsword. Confirmed no personal story, note, portrait or live resource counters in the selected records. In isolated Chrome sessions, the guest and DM tests passed, including reassignment while three nested windows were open. The separate Extras test also passed for both roles and mobile.
- One HTTP test reported ECONNRESET during a concurrent suite. A separate 22-test rerun passed. Check this in the final suite.

## 18 December 2026 · 04:36 UTC

- Character appearance now includes 20 palettes, 16 portrait frames, 13 backdrops and 20 dice finishes. Updated the real rolling dice, saved styles per sheet and tested the mobile picker. Chrome confirmed that restyling a die does not change the result, total or history. Regression runs passed for styles, companions, Bestiary, information panels, guest access, regular and custom sheets.
- Blood Hunter and its four Orders, Cobalt Soul, Gunslinger and Open Sea have dedicated progression, choices and resources. Added earlier Paladin and multiclass Channel Divinity corrections. The class review passed 97 targeted tests. Live costs and arcana casting are the next step.
- The spell review confirmed 391 revised handbook spell names and 987 core-class assignments. Checked 95 Xanathar’s and 21 Tasha’s spells in separate selection and reopening tests for the earlier rules. Corrected grant duplication, schools, ranges and scaling. 114 targeted checks passed. Crusader’s Mantle uses Evocation per the specific spell entry. The published Paladin table lists a different school.
- All three delegated reviews used GPT-6.3 Astra with ultra reasoning. The current review covers starting equipment, origin-specific rules and original ready-to-run encounter content. No account characters were changed.

## 18 December 2026 · 04:51 UTC

- Activated Blood Hunter rules on the live sheet. The explicit action pays a rolled hemocraft cost once. Each active weapon gets its own damage roll. Optional curse amplification, Souleater recovery and both patron spell costs use the correct counters. Damage uses the normal temporary HP and concentration flow. 24 server and character checks passed, followed by isolated player and DM windows and mobile casting.
- The quick-start equipment review covered all 27 class and edition combinations, 380 distinct earlier equipment choices and 17 current packages. The 2014 Fighter now carries its crossbow as a backup while wielding a longsword and shield. Saved, imported and manual equipment are left alone.
- Added private authoring under Library → Create for spells, weapons, gear, features, subclasses, species, backgrounds and feats. Grants can change scores, training, movement, defenses, HP, AC and initiative, unlock spells, and create attacks and rest counters. Private edits use revision checks and do not rewrite shared snapshots or existing characters. All 14 library checks and the end-to-end authored subclass, mobile, reassignment and sharing test passed.
- Registered the 48 new drop-in encounters and their browser test. Final integration tests, the Windows update and packaging checks still follow.

## 18 December 2026 · 05:03 UTC

- Crossed all 31 starter species with 12 backgrounds in both rule editions, including all 744 quick builds and reopens. Corrected origin choices, speed, spells and their cast levels, tool and language overlap, and Haunted One supplies. Four synthetic imports checked source-specific choices. Clockwork device expiration remains manual.
- Added ritual access from Wizard books, quick rituals, innate casting at a specified level, free and at-will casts, and separate daily and Pact costs for early Warlock invocations. Verified a level 2 innate reaction rolled 3d10, the DM saw its spent counter, and the player could still cast a book ritual on mobile. Prepared casting spent its normal slot. A full Node run passed 551 checks at this point.
- Exercised the native Windows updater against the publisher with disposable test keys and a simulated private release, including authenticated redirects, expiry, cancellation and signature checks. All seven checks passed. This is separate from checking the installed version and the published release.

## 18 December 2026 · 05:12 UTC

- In Bestiary → My creatures, DMs can create, edit, duplicate, import/export, roll and place monsters and animals, and use them in the encounter planner. Round-tripped all 798 editable source profiles. Local tests confirmed distinct custom and stock creatures with the same name, co-DM conflict protection, backup recovery, player privacy, and 360-pixel controls.
- Fixed a host-only roster boundary. A secondary DM can edit campaign material while only the host controls remembered seats. The tests cover name, identifier, assignment and role, deletion and addition, and a normal reissue after reopening. Saved library files recover valid entries when an old reference cannot resolve. Unknown links cannot be bookmarked, and unavailable rows can be removed or exported.
- Homebrew save-only powers and ability-sized pools no longer get accidental hit buttons on refresh. Built and tested the live Mutagencraft actions using all 20 formula definitions. Temporary changes run on a view copy so a modified ability and related weapon bonus cannot be saved as permanent sheet data. The focused run passed 31 checks.

## 18 December 2026 · 05:33 UTC

- Open Rules library from the main sidebar or an unassigned player seat. Start a character from a rule, choose multiple Saved entries to share, or export only Shared at table. Verified on a narrow screen that sharing two of three saved records and exporting them does not include the third one. A DM’s private list stays outside campaign data.
- The library’s 4,510 rows now include readable rule details. Fixed earlier-edition epic boons being displayed then rejected and a double-bladed scimitar’s bonus strike appearing only after a reload. The inventory update now preserves existing custom and spent actions.
- All 8,691 cases passed in the full catalog check. It covers 3,808 subclass and level combinations, 1,214 origin and feat cases in two editions, 977 spell entries and 2,692 gear and service entries. The separate Node suite passed 592 tests.
- Battle map artwork, stickers, tokens and reveals now work in the builder. Tested imported PNGs, fog, resize, role changes, revocation and host preview. Only pixels that fall entirely in revealed squares are sent to the player. A closed or reassigned seat loses access to old links. Players can keep images they already saw.
- Work continues on fixed-weight storage, cosmetic options, active form HP and the private Windows release.

## 18 December 2026 · 05:58 UTC

- Luke confirmed that the Windows app is the target and that updates should stay on GitHub. Both new and existing accounts still require permission for private downloads. The native Windows client used the local Git for Windows sign-in to fetch and verify all 128,693,675 bytes of the signed 0.1.11 release. Its second check returned current. No installation took place during this test.
- The sidebar, equipment, 2014 rules, adjustable style and shared-library tests now run against real packaged Windows apps. In isolated copies the Cleric spent a slot and recovered it from a popped-out window. The guest equipped a ring. Both windows showed AC going from 14 to 15 only after attunement, and the change survived reopening. The guest also opened a single shared rule. The package now includes the encounter planner’s CSS.
- Added private proposals for one saved rule at a time. Only that player and the campaign DMs can review the pending copy. 29 Node checks, two desktop-sized browser flows, and the WebView2 route and chunk checks passed.
- Added 160 distinct style choices in four categories and 20 matching sets. The guest version of Highlands uses an original etching and never requests the private atlas cover. Also fixed weight, capacity, coin allocations and speed when using nested ordinary or fixed-weight containers. Weight and volume warnings leave contents intact.
- Integrated active Wild Shape stats, rolled actions, speed and AC with the live sheet. The earlier Druid has a separate HP pool. Temporary HP absorbs damage first, then beast HP, with excess carrying over and one concentration check. Direct edits, gear, tracker, rolls, dungeon hazards and MCP share this logic. Scoped combat undo restores the correct form. Passed 68 focused checks plus a real two-window damage and undo scenario.
- The first complete application UI run passed 131 checks. Further desktop checks will include portable characters, authored item powers and class healing modifiers before publishing.

## 18 December 2026 · 06:05 UTC

- Desktop release candidate passed all 15 native checks using isolated test data. These include character export and import without overwriting an existing character, Life Domain spell dice and slots, rest, library access, privacy, save and reopen. Character files also passed 108 build combinations.
- Custom items can grant passive bonuses, require attunement and spend charges on powers. Confirmed the real sheet rolls once, the preview clears the power inputs, and bonuses survive Manage and roll back on unequip. Consumable changes now reach the linked tracker.
- All delegated work finished. Scope closed for the private Windows release. Keep automatic GitHub updates and apply on exit. No campaign-based update channel.

## 18 December 2026 · 07:25 UTC

- Began the 15-phase decoration and mapping update from v0.1.13. Split lighting and building materials, cultural and home artwork, and wilderness and dungeon art between three GPT-6.3 Astra Ultra agents. Main work covers the editor, rendering, campaign packs, layout, integration and release.
- Added 67 light fixtures, 352 cultural pieces in 22 traditions, and 310 wilderness drawings for 24 environments. Lighting now considers source size, openings, obstructions, room reflections and daylight. New drawings use paged textures and bounded detail caches. Wired 112 indoor and outdoor materials and seven path edge modes.
- A real Chrome session with a disposable SQLite campaign passed library search and filtering, collections, resizing, placement, changes of style and condition, undo, and path persistence. Release and full regression testing still to come.

## 18 December 2026 · 08:03 UTC

- Added 136 pieces made for the 17 campaign cities. Each district has a street and three furnished addresses. A six-person test party entered and returned from every address. Connected matching districts to the second atlas after a full regression run caught missing optional destinations.
- The workshop now has editable groups, wall and tabletop placement, brush controls, room layout tools, 316 arrangements and 175 room plans. The studio passed a Chrome test for pinning and rerolling, preserving locked objects, applying a layout, reloading and undoing.
- Added 34 effects and 15 kinds of player interactions. A two-window test checked that a player can read an approved letter without seeing its private text and can sit down and stand up. Remaining work includes the hospitality maps, final art checks, interaction links on duplicated groups, performance and release validation.

## 18 December 2026 · 08:40 UTC

- The decoration and mapping update now covers all 15 chapters in MAPPING-UPDATE.md. The final library contains 2,270 entries across 89 categories, including 1,967 new drawn objects and 34 effects. All entries rendered at two sizes in Chrome. Fixed the edge of a hanging vine and verified the atlas digests again.
- Added 15 new venues with 18 floors, 1,285 editable props, 108 tested doorways and 30 optional hosts. Each has prices, a rumour and a private explanation. All 51 city interiors have distinct footprints. Existing campaigns are unchanged unless the DM adds a map.
- Closed the loop on copied lamp switches, partial paths through fog, hidden DM-only layout modules, art cache invalidation and the cost of the animation layer. The 4,526-object regression settled 480 customised designs in four paints. Browsing the map gallery uses one shared decoration thumbnail sheet.
- All 672 Node checks passed. Verified 172 day and night renders covering all 86 new floors in the actual map renderer. Isolated host and player Windows processes also passed joining, loading art and reading a letter without its private note. Full UI rerun and signed release are next.

## 18 December 2026 · 08:46 UTC

- Windows 0.1.14 release candidate passed a full run of all 60 UI suites, 16 checks of the packaged editor and 16 host and guest checks with two temporary desktop profiles. A separate capture run stalled on the covered host window. Kept covered test windows rendering during optional screenshots and verified the review dialog and player map. These flags apply only to the test processes.
- The 4,526-object stress scene recorded 2.1 ms of CPU time per cached camera pan on the test PC. In a separate Chrome test, all library thumbnails used one shared page of the new art. The twenty-edit memory measurement was 1,216 MiB across Chrome processes, or 941 MiB with reduced memory enabled. The prior version used 1,197 MiB in that test. These measurements do not represent the installed program’s private memory.
- Final review includes the existing Windows signing and automatic update process. Keep both public release destinations unchanged. Local gallery captures are excluded from the build and repositories.

## 18 December 2026 · 09:28 UTC

- Reproduced the DM daytime dimming in White Clay Quay. Removed the automatic unseen-square tint from the DM editor. Added an explicit local fog preview and a visible close control. Verified by rendering both states in a temporary campaign and checking that a player still received zero unrevealed objects.
- Inventoried 152 Age of Steam premade maps with 646 floors. Separated the 365 original address floors from street plans, dungeons, side destinations and the newer quarters and venues. The original factory layouts remain available for saved-plan comparison.
- Added regional materials and lighting, address briefs and custom scenes for the Grand Terminus, Aeroplane Works, Cathedral of the Sun and other landmarks. The first 38 integrated tests passed. Rendering showed that ornate tile on large expanses obscured some props and that some small rooms still needed a fixture. Refinement and saved-game testing are in progress.

## 18 December 2026 · 09:55 UTC

- Finished all 152 Age of Steam premade maps. The 646 floors now have 5,463 extra objects, 22,422 existing pieces with different artwork, 2,788 surface changes and 6,474 objects with individual light settings. The 365 original address floors are distinct. All 12 district expansion designs use the local style when added to a Steam town.
- Reviewed the day and night renders. Corrected inherited climates, kept the Holy City's suspended sun separate from Lilium's moonwell and fitted lights to rooms. The local review gallery contains 1,292 previews. It is excluded from distribution.
- Compared unpersisted stock templates against fresh builds. All 646 floors matched in memory. The later test of a full SQLite library exposed a separate rotation issue, recorded below. On a host launch, the update saves a campaign checkpoint and upgrades matching stock pieces in one transaction. Skips rebuilt floors and preserves player tokens, door state, routes, fog history and custom pieces. A restored checkpoint stays restored. Read-only tools do not start an upgrade.
- The Holy City test measured 136 in daylight and 64 with the optional fog tint on the same canvas. Opening and closing the preview now leaves the table revision unchanged. A real radius change saves once. Player tests saw zero objects on the unrevealed quay.
- Release checks for 0.1.15 include 709 passing Node tests and all 61 browser suites. The packaged app passed 17 host checks and 16 multiplayer checks, including a simulated 194-floor campaign upgrade, a hand edit, daylight and the recovery checkpoint. Tests used disposable libraries.

## 18 December 2026 · 10:04 UTC

- Published 0.1.15 to both GitHub repositories. A further end-to-end check with the actual packaged 0.1.14 runtime saved all 152 maps together in SQLite. Serialization converted 439 negative-zero rotations to zero. The initial comparison treated them as edits, keeping some old artwork and skipping 15 of the 5,463 new objects. The original checkpoint remained intact.
- Version 0.1.16 treats the two rotations as equal and completes matching rooms for hosts that already opened 0.1.15. A second checkpoint protects those corrections. The correction skips rooms with later layout edits and leaves restored maps alone. Verified the full 0.1.14 upgrade and the path through the 0.1.15 package. All 53,494 pieces matched the new layouts, existing IDs survived, and restoring the original checkpoint reproduced the entire saved campaign byte for byte on both paths.
- Added three SQLite regressions including a changed bath and a previously restored city. All 712 tests passed. Isolated the WebView2 test endpoint on each restart after a previous test instance briefly answered the next instance's connection. Kept covered temporary host windows rendering for optional captures after a screenshot stalled. Both adjustments are confined to the desktop test harness.

## 18 December 2026 · 11:12 UTC

- Improved desktop navigation on the atlas and inside maps. Kept the DM’s street view, decoration shelf and canvas on ordinary building visits. Reused full-resolution scenery when the camera or a token moves. A change to a canopy, selection, zoom, shadow threshold, floor or artwork can still trigger a fresh draw. Kept the direct path for low-memory mode and player views. Fixed a first-load blur on Vernie’s fountain.
- Local DM edits now copy only the parts that can change. A dropped piece stays put until the host answers and returns to its saved position if the write fails. The SQLite revision, validation, undo history, guest projections and conflict checks remain in effect. Empty party floors with no manual reveals keep their explored terrain without recalculating it.
- Compared 0.1.16 and the new build on the same Windows computer in a disposable eight-map library with 194 floors. At 1572 × 959, Graindonedain averaged 25.8 → 4.1 ms per pan frame, 24.7 → 6.9 ms per token drag frame, 56.4 → 35.5 ms per zoom frame and 23.7 → 11.7 ms from selection to frame. After entering a building once, returning to the street took 9–10 ms. Ten repeat drops after the first had a median save response of 179 → 94 ms. The two versions saved the same position. First visits and first close-ups can still take longer.
- Checked all 17 Age of Steam cities, including day, night, fog, trees and detail at several display scales. Compared lighting separately across 924 matching frames and all 145 outdoor materials pixel for pixel. Full map comparisons retained small differences in edge blending. Added coverage for late artwork, canopy fading, hit detection, rollback, undo, fog, atlas visibility and floor changes. Passed 719 automated tests, 65 browser suites, both map memory modes, 17 Windows host checks and 16 multiplayer checks.

## 19 December 2026 · 17:10 UTC

- Built The Long Divide as a separate Western campaign and a reusable 3,600-mile starting atlas. Its ten kingdoms are split five per continent. Wintermark holds the entire snowy western north. Rosemere remains the largest eastern kingdom after reducing its island by about 13% in area. There are no cities, railways, stations, NPCs or starting pins.
- Traced the mainland, lake and island separately. The DM can switch between Atlas, Territories and Terrain, click a country to edit it, and adjust shared boundaries and labels before placing any sites. Travel reveals the painting to players without exposing the political overlay.
- Verified kingdom areas, 64 lake crossings, shared boundaries, blocked invalid edits and clean campaign exports. All 725 automated tests, 18 Windows host checks and 17 multiplayer checks passed. Windows tests cover saving and restarting the app, co-DM access and demotion. Existing campaigns keep their own scales, art and travel history.

## 19 December 2026 · 17:59 UTC

- Settled The Long Divide with 20 cities and 34 towns across all ten kingdoms. Each has its own illustration, a civic building, a saloon or inn and a local trade. All 54 maps open from the atlas. First entry creates the editable streets and rooms, so browsing the atlas keeps saved campaigns small.
- Linked 16 cities and nine towns with 25 depots on seven railways. The 24 track segments stay on their respective landmasses. Stations supports filtering by railway and each depot lists the connecting stops. Sawyer’s Bend, Sundown, Goldenrod and Gator’s Rest are reached overland or by water.
- Added 19 Western furnishings, 752 enterable buildings across 860 floors and 187 shortcuts to local landmarks and stations. Saved changes and each DM’s selected floor survive reopening. The upgrade creates a checkpoint, preserves the existing map and skips replacement artwork. Hidden locations, the network and private leads stay out of player views.
- Passed 742 automated tests, the full browser suite, a separate railway survey, 18 Windows host checks and 17 multiplayer checks. Verified both standalone and attached maps, all seven line filters, every station and landmark link, six-person access at each building, a concurrent first visit, editor saves, a restart and checkpoint restoration.
