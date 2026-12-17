# Running encounters

## Combat tracker

Open **Encounter settings** to name the fight and choose either or both movement rules. Both default to off for existing campaigns.

- **Turn order** restricts player token moves and door interactions to the current turn. The DM can still rearrange scenery and bystanders.
- **Movement limit** checks cumulative feet across drags. A diagonal step costs 5 ft. Difficult terrain costs 10 ft. A queued move is checked when submitted and charged once on approval. The server checks authenticated characters again. One DM override permits one free token drag or approved move and ends on the next turn. Players cannot consume it.
- Select **Effects** to adjust speed, spent movement, terrain, concentration and conditions. Duration zero lasts until manually removed. A one-round effect ends at the next round boundary.
- Select **Action**, **Bonus** or **Reaction** to mark it spent. Select again to restore it. These refresh on the actor’s next forward turn. Movement refreshes each round.
- Damage checks temporary HP before HP. Concentration prompts use the original damage, with DC 10 or half damage rounded down, whichever is higher. Resolve each check or request a Constitution save from the linked character. Zero HP ends concentration.
- **Boss** configures legendary actions, resistance uses, a lair action and any number of HP thresholds up to 20. The tracker prompts when a threshold is reached. The DM confirms a new phase, resolves its described effect and spends counters. Legendary actions refresh at the start of the boss’s turn. Lair actions refresh each round. Resistances remain spent until reset.
- **Reinforcements** holds an NPC or an existing enemy turn off the shared floor. Use a round, HP threshold or manual cue. The tracker prompts for the DM to bring them in. **Conceal** can hide both a turn and its NPC token. **Reveal** offers explicit sharing of a private record. The public summary, map visibility and fog rules still apply. Concealing a token does not erase previously shared codex knowledge.
- **Presets** save the current initiative, resources, boss phases, reinforcements, day or night, and optionally a floor’s cast positions, carried light, lamp switches, night sight and areas. Loading creates a fresh encounter for roll matching and restores those settings against the same characters and map objects. Resolve pending token requests before loading. Missing objects require a new preset.
- **History** retains the latest 250 changes. Undo works newest first for up to 16 changes within a two-million-character snapshot budget. It verifies the current values before restoring changed fields and leaves unrelated map details, new codex records and Discord review decisions intact. Previous turn moves the pointer only. Use Undo to restore spent actions, HP, effect timers or a roll application.

**Build encounter** suggests a target from the party’s recorded levels, health, exhaustion and the DM’s estimate of remaining spells and abilities. Multiclass levels are added, with level 2 used when unknown. Each character starts with 50 × level + 25 × level² XP, scaled for health, exhaustion and resources. A character at zero HP contributes nothing. This is a planning estimate. Adjust the target for terrain, tactics and table rules.

## Map tools

Open the map’s combat panel to find the active token, plan reachable movement or choose a cover target. Five rays from the acting token to the target’s centre and corners estimate cover. Doors, furniture, rotated props, explicit cover ratings, broken structures and walls contribute. Judge height, special abilities and unusual objects at the table.

In **Ruler and spell areas**, place a shape. **Share area** replaces the quick marker. **Keep as a lasting area** creates an independent area with a private name, optional owner, timer and visibility setting. Each floor supports up to 32. The DM sees which token centres are inside. Players receive only visible shared geometry. Names, owners and duration remain private.

## Discord rolls

Request an initiative roll, check, save or dice expression from one character, a selected group or everyone. Players get their own Avrae command. A group card lists outstanding replies and totals awaiting review. When combat is active, each request links to its encounter. A private DC and optional failure damage, success damage rule and timed condition remain on the DM side.

The optional host reader retains only a total, notation, message ID and time in its preview. Match the timestamp, command, character and encounter before linking a bot reply. No automatic matching by display name and no outbound Discord posts occur.

After accepting a total, use **History** to review and approve initiative or an effect. Check damage and any condition before applying. A result cannot affect another encounter, a different character or the same fight twice. Undo restores the prior state and makes the reviewed result available again.

## Verification

Run the following checks from the workspace. The browser scripts require Playwright and Chrome. All server tests use temporary databases and loopback addresses. Discord imports use test doubles.

- `node --test tests/battle.test.mjs tests/adventuring.test.mjs tests/rolls.test.mjs`
- `node tests/battle-browser.mjs`
- `node tests/rolls-browser.mjs`
- `node tests/adventuring-browser.mjs`

