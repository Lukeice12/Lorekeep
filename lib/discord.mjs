// Optional, host-initiated read of a single configured channel. Neither the
// address nor the bot token comes from the campaign, a player or a URL field.
import { check, InputError } from './input.mjs';
import { parseAvrae, validMessageId } from '../public/rolls.mjs';

function extract(message, channel, author) {
  if (
    !message ||
    message.channel_id !== channel ||
    message.author?.id !== author ||
    message.author.bot !== true ||
    message.webhook_id ||
    !validMessageId(message.id)
  )
    return;
  const sections = [message.content];
  for (const embed of message.embeds || []) {
    sections.push(embed.title, embed.description);
    for (const field of embed.fields || []) sections.push(field.name, field.value);
  }
  const text = sections.filter((v) => typeof v === 'string').join('\n');
  const total = parseAvrae(text);
  const at = Date.parse(message.timestamp);
  if (total === null || !Number.isFinite(at)) return;
  // Only short dice notation leaves the reader. Channel prose, attachment
  // URLs, authors and mentions never go into the HTTP preview or the save.
  const dice = text.match(/\b\d{0,3}d\d{1,5}\b/i)?.[0] || '';
  return { id: message.id, at, dice, total };
}

export function createDiscordReader({ env = process.env, fetchImpl = fetch, now = Date.now } = {}) {
  let busy = false,
    next = 0;
  return async () => {
    const channel = env.LOREKEEP_DISCORD_CHANNEL_ID,
      author = env.LOREKEEP_DISCORD_DICE_BOT_ID;
    const token = env.LOREKEEP_DISCORD_TOKEN;
    check(
      validMessageId(channel) &&
        validMessageId(author) &&
        typeof token === 'string' &&
        /^[a-zA-Z0-9._-]+$/.test(token),
      'Configure the host bot token, dice channel ID and dice bot ID in DISCORD.md, or paste a result instead.',
      409,
    );
    check(!busy && now() >= next, 'Wait before checking the dice channel again.', 429);
    busy = true;
    next = now() + 3000;
    try {
      const response = await fetchImpl(
        'https://discord.com/api/v10/channels/' + channel + '/messages?limit=25',
        {
          method: 'GET',
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: 'Bot ' + token,
            'User-Agent': 'DiscordBot (http://127.0.0.1, 1.0) Lorekeep',
            Accept: 'application/json',
          },
        },
      );
      if (response.status === 429) {
        const delay = Number(response.headers.get('retry-after'));
        next = now() + 1000 * (Number.isFinite(delay) && delay > 0 ? Math.ceil(delay) : 30);
        throw new InputError('Discord asked Lorekeep to wait. Try again later.', 429);
      }
      check(
        response.ok,
        'Discord could not read this channel. Check the host bot and channel permissions.',
        502,
      );
      const data = await response.json();
      check(Array.isArray(data), 'Unexpected Discord response.', 502);
      return {
        results: data
          .slice(0, 25)
          .map((m) => extract(m, channel, author))
          .filter(Boolean),
      };
    } catch (error) {
      if (error instanceof InputError) throw error;
      throw new InputError('Discord is unavailable. Try again later or paste a result.', 502);
    } finally {
      busy = false;
    }
  };
}
