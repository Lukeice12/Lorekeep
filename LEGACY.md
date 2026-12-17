# Estates & downtime

Open **Campaign → Estates & downtime**, or use the **#legacy** route. The ledger reads the campaign’s Living world calendar. Advancing days moves that clock for everyone. It can change the weather, bring a festival due and deliver letters. The DM reviews wages, completed work and production before they change a balance.

## Holdings and company

1. Open **Holdings → New holding**. Choose a character or the party treasury, a location, a purchase price in copper pieces and a number of construction days. Zero days creates a finished level-one holding.
2. Set income and a material yield per level per day. A level-two farm with a daily yield of three flax produces six units a day. Use **Collect** to deposit completed days in the owner’s pack or party treasury. Larger harvests settle in batches that fit the inventory limit. Moving the calendar backwards cannot collect those days twice.
3. **Upgrade** charges the owner up front. Collect accrued output at the previous level before completing construction. You can rename, relocate, transfer and change production through **Manage**. Ownership transfers reset sharing.
4. **Company** links an NPC or independent hire to a holding and employer. Hirelings, followers and employees accrue daily wages. Pay outstanding wages before reassignment or release. A former employer’s debt transfers with the hire.
5. Record a mount, cart or ship with its cargo capacity and daily mileage. **Manage** tracks condition, cargo weight, care and repairs. Travel advances the shared calendar and records mileage and a destination. The fleet ledger does not reposition atlas markers. Cargo weight is entered manually.

The original Treasury remains the source of truth for balances and inventory. All costs use copper pieces. A player-owned property uses that adventurer’s purse. The party pays for tournament prizes and courier fees. A failed operation leaves the balance, items and project status unchanged.

## Projects and festivals

An adventurer can have one open downtime project. Gathering adds a named material to the character’s pack. Crafting uses a completed workshop and a recipe in the Treasury catalogue. The recipe’s materials and fees are checked and consumed when the DM finishes the project. Work pays the agreed sum. Language study updates the character’s recorded languages. Research and training save their results in the timeline.

Festivals share the recurring Living world calendar. A tournament can start on the next festival or on another chosen day. Select 2–32 contestants. The treasury reserves the purse when the tournament is created. The DM picks the winner of each displayed pairing. Winners rejoin the end of the queue until one champion remains. A PC receives the prize in their own purse and an optional private title. NPC winnings leave party funds. Removing an unfinished tournament refunds its purse once.

## What players see

On the player’s **Character** tab, **Your legacy** shows only eligible records. A spectator, unassigned seat or deleted character receives none of these records.

| Record | Audience |
| --- | --- |
| In-game letter | The addressed character once its delivery day arrives |
| Shared inscription | Characters whose recorded languages match the inscription |
| Shared title or achievement | The recipient, with name and date only |
| Shared holding | The owner, with name and level only |
| Shared homebrew rule | All assigned player characters |

Letters are fictional campaign records. No email, Discord post or outside message is sent. Adjust languages in the DM’s Party editor. Language matching ignores case and extra space. The player receives no unreadable translation. Rules are reference text and leave automated combat calculations unchanged.

## Lineages and history

Create parent-child relationships between characters and NPCs under **Lineages**. Each house groups relatives by generation. The same ties appear in Relationships. A person cannot become their own ancestor through another house. Removing a family tie preserves unrelated codex links.

**Chronicle** combines manually dated events with milestones from construction, journeys, downtime, awards and tournaments. Link a historical event to any codex record, including a session or quest. **Draft session recap** opens a private, editable journal draft with the campaign’s session and quest counts, accepted roll totals, private DC statistics, fleet mileage and recent history. Review it before saving or sharing.

## Verification

Run the domain tests with `node --test tests/legacy.test.mjs`. Run `node tests/legacy-browser.mjs` with Playwright and Chrome for a temporary SQLite campaign, an invited player, delivery and privacy checks, and desktop and narrow-screen layouts. No live campaign is needed.

