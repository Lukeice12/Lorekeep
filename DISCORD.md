# Discord rolls in Lorekeep

## Run a session without a reader

1. In **Play together**, assign each player a character. The optional Discord channel link gives players a shortcut to your dice channel. Pasting a link grants no access to the channel.
2. Open **DM tools → Discord rolls → Request roll**. Choose one character or the entire party. Pick initiative, a skill, a saving throw or a dice expression such as `2d6+3`. The message goes to the player. The difficulty class stays with the DMs.
3. Players see a gold reminder on **Table** and their own requests on **Discord**. Copy the command and paste it into your dice channel. Initiative uses the modifier saved at request time. Skill checks and saves use the active character in Avrae. Adapt the default `!` prefix if your server uses a different one. See [Avrae’s command list](https://avrae.io/commands/) and [character setup](https://avrae.readthedocs.io/en/latest/cheatsheets/get_started.html).
4. Choose **Enter result** and type the total or paste a single Avrae reply. Check the detected number before submitting. A DM can also enter a result for an in-person player. The parser recognises a single result such as `1d20 (14) + 3 = 17` or `Total: 17`. Enter the result by hand for ambiguous messages, multiple rolls and unsupported formats.
5. A DM chooses **Accept** or **Decline**. Under **History**, use **Ask again** to request a fresh roll. Accepted initiative has a separate **Apply initiative** action. It updates the linked turn while preserving current HP and conditions, or adds the character to combat using their saved stats. Set maximum HP before adding a new turn.

The campaign keeps the request, result, source and review decision. Pasted message text stays in the browser. The current assignee sees that character’s requests, totals and decisions. Assigning the character to someone else transfers access to that history. Players cannot submit for a different character, replace a submitted result or apply a roll to combat.

## Optional host-only Discord reader

The reader is off until configured. It never posts to Discord. Use a dedicated text channel and tell the group that the host can read recent dice results. Keep regular conversation in other channels.

1. Create a separate bot application you control in the [Discord Developer Portal](https://discord.com/developers/applications). Install that reader bot in your server using [Discord’s bot setup guide](https://docs.discord.com/developers/quick-start/getting-started). Limit its access to the dedicated channel with **View Channel** and **Read Message History**. It needs no sending or administrator permissions. See [Discord’s channel history requirements](https://docs.discord.com/developers/resources/message#get-channel-messages).
2. Enable **Message Content Intent** on the reader application’s Bot page so Discord can return dice replies and embeds. Some applications require approval. See [Discord’s Message Content Intent documentation](https://docs.discord.com/developers/events/gateway#message-content-intent).
3. Enable Discord Developer Mode and copy the channel ID and the user ID of the bot that **produces** the dice replies, such as Avrae. See [Discord’s guide to copying IDs](https://support.discord.com/hc/en-us/articles/206346498-Where-can-I-find-my-User-Server-Message-ID).
4. Provide these environment variables to the local Lorekeep server process before starting it.

| Variable | Value |
| --- | --- |
| `LOREKEEP_DISCORD_TOKEN` | Raw token for the reader bot you control |
| `LOREKEEP_DISCORD_CHANNEL_ID` | Numeric ID of the dedicated text channel |
| `LOREKEEP_DISCORD_DICE_BOT_ID` | Numeric user ID of the dice bot whose replies you trust |

Use the token only on the host. Keep it out of campaign data, links, screenshots, shared scripts and source control. Use a Discord bot token as documented in [Discord’s authentication guide](https://docs.discord.com/developers/reference#authentication). Lorekeep reads the running process environment. A project `.env` file is unnecessary.

For a one-session setup in PowerShell 7, run these commands from the Lorekeep directory. Stop any previous instance before starting another on the same port.

```powershell
$env:LOREKEEP_DISCORD_CHANNEL_ID = Read-Host 'Dice channel ID'
$env:LOREKEEP_DISCORD_DICE_BOT_ID = Read-Host 'Dice bot user ID'
$env:LOREKEEP_DISCORD_TOKEN = Read-Host 'Reader bot token' -MaskInput
try {
  node server.mjs
} finally {
  Remove-Item Env:LOREKEEP_DISCORD_TOKEN
}
```

In the local host window, open **Discord rolls → Read dice channel → Read latest**. Lorekeep makes one read of the most recent 25 channel messages. It filters the response by the configured bot’s ID, skips webhooks and keeps only single totals. The local preview shows the time, dice when recognised, the result and an abbreviated message ID. Match it against Discord and choose the correct request. Lorekeep does not infer a character from a Discord name. The selected result and message ID are saved for review. A message can be matched once per campaign.

The channel and bot are fixed for the running host, independent of any campaign’s player shortcut. Co-DMs can issue requests, enter totals and review results. Only the local host can fetch Discord messages. Lorekeep performs no background polling of Discord. If no results appear, check the IDs, permissions, intent and recent channel activity. Manual entry remains available while offline or rate limited.
