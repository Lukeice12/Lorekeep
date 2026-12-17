import { InputError } from './input.mjs';

const endpoint = 'https://character-service.dndbeyond.com/character/v5/character/';
const invalid = 'D&D Beyond returned an unreadable character sheet. Try again later.';
const unavailable = 'Could not reach D&D Beyond. Try again later.';
const privateSheet = 'D&D Beyond denied access. Check that Character Privacy is set to Public.';
const tooLarge = 'This D&D Beyond sheet is too large to read. Try importing a PDF instead.';

// Only messages created here may cross the HTTP boundary. Even JSON syntax
// errors can contain fragments of a sheet.
class BeyondError extends InputError {}

function checkResponse(response, maxBytes) {
  if (response.redirected) throw new BeyondError(unavailable, 502);
  if ([401, 403].includes(response.status)) throw new BeyondError(privateSheet, 403);
  if (response.status === 404)
    throw new BeyondError('D&D Beyond could not find this character. Check the link and privacy setting.', 404);
  if (response.status === 429)
    throw new BeyondError('D&D Beyond asked Lorekeep to wait. Try again later.', 429);
  if (response.status !== 200) throw new BeyondError(unavailable, 502);
  if (!response.body || !/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')))
    throw new BeyondError(invalid, 502);
  if (Number(response.headers.get('content-length')) > maxBytes) throw new BeyondError(tooLarge, 502);
}

async function readCharacter(reader, maxBytes, id) {
  // Content-Length may be missing or describe compressed bytes. Bound the
  // actual decoded stream before parsing it, including multibyte characters.
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0, text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) throw new BeyondError(tooLarge, 502);
    text += decoder.decode(value, { stream: true });
  }
  let result;
  try {
    result = JSON.parse(text + decoder.decode());
  } catch {
    throw new BeyondError(invalid, 502);
  }
  const data = result?.data;
  if (result?.success !== true || !Number.isSafeInteger(data?.id) || String(data.id) !== id)
    throw new BeyondError(invalid, 502);
  // The anonymous v5 endpoint currently gates access via HTTP status and
  // omits visibility fields. Never accept an explicit denial either.
  if (data.isPrivate === true || data.isPublic === false) throw new BeyondError(privateSheet, 403);
  return data;
}

export function createBeyondFetch({
  fetchImpl = globalThis.fetch, timeoutMs = 10_000, maxBytes = 8 * 1024 * 1024,
} = {}) {
  return async function fetchCharacter(id, signal) {
    if (typeof id !== 'string' || !/^[1-9]\d{0,18}$/.test(id))
      throw new BeyondError('Enter a D&D Beyond character ID.', 400);
    if (signal?.aborted) throw new BeyondError('D&D Beyond request canceled.', 409);

    const controller = new AbortController();
    const interrupted = Promise.withResolvers();
    const cancel = () => {
      interrupted.reject();
      controller.abort();
    };
    const timer = setTimeout(cancel, timeoutMs);
    signal?.addEventListener('abort', cancel, { once: true });
    let reader;
    try {
      const request = fetchImpl(endpoint + id, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: controller.signal,
      });
      // One deadline covers both connecting and reading a stalled body.
      const response = await Promise.race([request, interrupted.promise]);
      reader = response.body?.getReader();
      checkResponse(response, maxBytes);
      return await Promise.race([readCharacter(reader, maxBytes, id), interrupted.promise]);
    } catch (error) {
      if (signal?.aborted) throw new BeyondError('D&D Beyond request canceled.', 409);
      if (controller.signal.aborted) throw new BeyondError('D&D Beyond took too long to respond. Try again later.', 504);
      if (error instanceof BeyondError) throw error;
      throw new BeyondError(unavailable, 502);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      reader?.cancel().catch(() => {});
    }
  };
}
