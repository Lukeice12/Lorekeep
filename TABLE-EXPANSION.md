# Running a multiplayer session

Open **Play together**, choose the scene and click **Host Online**. For LAN or a configured HTTPS proxy, select that connection and use **Open table**. Click **Copy code** and send the code to your group privately.

1. In the Windows app, friends select **Join game**, paste the complete code and enter a display name. **Request to join** opens a waiting screen for up to five minutes.
2. Open **Review** for each friend. Compare the four digits with the person over voice or in a private message. A name alone cannot identify your friend.
3. Choose a saved seat or select a new role and character. Use **Approve & join** for a verified friend and **Decline** for an unexpected request. Choose Dungeon Master only for someone you trust with private campaign information.

**Lock** stops new requests and dismisses pending ones. **New code** opens a fresh 15-minute window. Approved seats stay connected. If someone prefers a browser, choose **Invite** and privately send a personal link. They select **Join table** in the browser or paste the link in **Join game** in Lorekeep.

A spectator gets the public codex, shared scene and public turns. Spectators cannot move tokens, write to the party, roll, edit sheets, trade or access player handouts.

**Close table** ends the temporary Cloudflare link. Before closing, remind players to save private NPC names under **Codex → My private NPC names → Download names**. The next online table has a new address. Players can use **Restore names** at their remembered seat. Keep the downloaded file private.

## Returning guests

**Remember this seat** saves its display name, player or spectator role, stable seat ID and character assignment with the campaign. When friends return after closing the guest window, they can choose **Join game → Rejoin last table** during an active session. The shortcut stores only the table address and its expiry. **Forget shortcut** clears the address. **Sign out** ends access.

**Close table** invalidates every link and session. On reopening, have your friends enter the new group code and select their saved seat in **Review**. Alternatively, select a seat marked **Seat saved** and issue a **New invitation**. Send it privately. It works once for 15 minutes. A connected app or browser can resume after a network interruption while the table and 12-hour session are still open. Replacing the invitation signs that guest out. A forgotten or removed seat cannot reclaim its data by using the same display name. Co-DM grants never persist.

Removing an assignment leaves the character and the character’s equipment intact. A remembered seat and the character it controls are different identities. Notes, individual player handouts and personal pins follow the seat. Character handouts, languages, introductions, trades and inventory follow the character. Campaign backups contain this data. Credentials stay in server memory.

## Splitting the party

Select a member and choose **Set scene**. You can show a different map or floor, show no map, or have them follow the main display again. **Reunite party** clears all separate scenes. A deleted private scene goes dark. Choose **Preview as player** to open a live read-only copy of that member’s guest screen. It uses the same server projection as their actual browser, including private information and market availability. Keep previews on your private screen.

Enable **Let players follow my camera**, open the relevant map or floor, and pan or zoom. Only camera movement on a published scene reaches that scene’s viewers. On **Table**, guests can follow the DM or turn active follow off for a free camera. When their character is visible on a local map, **Follow my token** centers the view on that character at their chosen zoom. It follows movement committed by the server, including moves approved by the DM.

**Bring everyone to my view** in Play together publishes the last framed scene and centers all viewers there, including anyone with a separate scene. The confirmation names the scene. Personal token follow resumes on the next move. Moving the camera leaves hidden terrain concealed. The guest **Pin a note** button places a personal marker at the center of the current view. Select it on the map or in the list to read or remove it. Only that seat and DMs can see these marks.

## Sharing knowledge

* Use **Send handout** for text or a PNG, JPEG or WebP of up to 3 MiB. Choose an individual player, character, language, background or the party. Languages are comma separated. Backgrounds and languages use case-insensitive exact matching against fields maintained by the DM in the character editor. **Handouts & notes** lets the host withdraw handouts or remove party notes. A withdrawal blocks later requests for that handout and its image. Recipients may already have saved copies.
* For an ability-based discovery, choose **Minimum ability score**, select one of the six abilities and enter a minimum. Review the matching characters and their scores before sending. Only those characters have access while they meet the threshold. Raising a score later cannot grant a new recipient access to an old clue. Reissue the handout if a new character qualifies. Access to an attached image follows the same checks.
* In **NPC introductions**, enter an alias and a separate first impression. Check the characters who know the true identity. Other viewers see the alias and first impression in the codex, map, visible tokens and shared combat order. Leave the alias empty for normal sharing. Sharing the NPC itself remains a separate decision. Check manually written labels, art, text and market names for spoilers.
* In **Quest objectives**, select a shared quest and check the goals players should know. All other objectives stay private, including completed ones. Checked goals show completion status in the guest codex.
* A **Ready check** collects a response per player. Restart to clear responses. Guests can respond from Table or Party. **Party** also holds handouts and shared notes, which players can add and remove under their own seat.

## Trading and loot

An open shop or chest without any links is available to every assigned character. For a linked local map or floor, publish that scene and place a shared character token there. If a prop or NPC is linked too, the character must be within two squares of its visible position with no intervening wall, window or closed door. Both links must be reachable if present. For an atlas location alone the site must be discovered and within the current party sight radius on that atlas, or the character must be on a published local floor at that site. A previously explored area alone grants no access. The server checks availability when displaying offers, receiving requests and approving a linked request.

The Market retains the DM review queue. For direct exchanges, both characters must be shared. Use **Party → Make offer**. Choose an item stack, gold or both. Ask for gold or a named item in return, or leave both blank for a gift. The other player can decline or review the transfer and select their own matching stack. The sender can cancel pending offers. Items and coins move atomically on acceptance after both purses and stacks are checked again. No money or item is reserved by an open offer. Unidentified items show their public label. Transfers appear in the DM treasury ledger.

## Updating character sheets

Use **Refresh from PDF** on a character. The browser reads the fillable file locally, shows old and new values side by side, and lets you uncheck any imported value. Absent fields keep their current values. Save after review. Live HP, conditions, quick references, inventory and resources stay intact. The history shows up to 60 recent stat changes. Record spells, abilities and resources by hand under **Spells, abilities & resources**. Open the canonical Beyond link for the complete character. Changes in Lorekeep do not update Beyond.

## Verification

Run `node --test tests/table-expansion.test.mjs` for privacy, reach, reconnect, deltas, handout images, assignments and trade checks. With Playwright, Chrome and pdf-lib available, run `node tests/table-expansion-browser.mjs` and `node tests/guest-browser.mjs` for mobile and multiplayer workflows. These tests use isolated temporary SQLite files and local HTTP listeners.
