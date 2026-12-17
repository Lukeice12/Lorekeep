// Edits replace changed objects and keep the others by identity. Retain the
// changed span only. Replaying a step builds a new array without mutating
// the saved floor or deduplicating objects with coincident geometry.
export function inverseEdit(before, after) {
  let start = 0,
    end = before.length,
    stop = after.length;
  while (start < end && start < stop && before[start] === after[start]) start++;
  while (end > start && stop > start && before[end - 1] === after[stop - 1]) {
    end--;
    stop--;
  }
  return { start, stop, restore: before.slice(start, end) };
}
export function replayEdit(objects, { start, stop, restore }) {
  return objects.slice(0, start).concat(restore, objects.slice(stop));
}
