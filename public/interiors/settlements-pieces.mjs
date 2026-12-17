export function name(object, title) {
  object.name = title;
  return object;
}

export function furnish(put, placements) {
  for (const [asset, x, y, angle, scale, title] of placements) {
    const object = put(asset, x, y, angle, scale);
    if (title) name(object, title);
  }
}
