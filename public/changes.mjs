// Sparse JSON changes. Paths are relative to one exact revision. Edits contain
// only new values, so an outgoing player diff never includes a removed secret.
const record = x => x !== null && typeof x === 'object';
const allowed = key => typeof key === 'string' && !['__proto__','prototype','constructor'].includes(key);
export function changes(before, after) {
  const out = [], path = [];
  function visit(a, b) {
    if (a === b) return;
    if (!record(a) || !record(b) || Array.isArray(a) !== Array.isArray(b) || path.length >= 32) {
      out.push([path.slice(), b]);
      return;
    }
    const start = out.length;
    if (Array.isArray(b)) {
      let n = Math.min(a.length, b.length), i = 0;
      // Preserve common rows on both sides of an insertion or deletion.
      for (; i < n; i++) {
        if (a[i]?.id !== b[i]?.id || (a.length !== b.length && a[i]?.id == null && a[i] !== b[i])) break;
        path.push(i); visit(a[i], b[i]); path.pop();
      }
      if (i !== a.length || i !== b.length) {
        let j = 0;
        while (j < n - i) {
          const left = a[a.length-j-1], right = b[b.length-j-1];
          if (left !== right && (left?.id == null || left.id !== right?.id)) break;
          j++;
        }
        out.push([path.slice(), i, a.length-i-j, b.slice(i, b.length-j)]);
        for (let k = j; k > 0; k--) {
          path.push(b.length-k); visit(a[a.length-k], b[b.length-k]); path.pop();
        }
      }
    } else {
      for (const key of Object.keys(a))
        if (a[key] !== undefined && (!Object.hasOwn(b,key) || b[key] === undefined)) out.push([[...path,key]]);
      for (const key of Object.keys(b)) if (b[key] !== undefined) {
        path.push(key); visit(Object.hasOwn(a,key) ? a[key] : undefined, b[key]); path.pop();
      }
    }
    if (out.length-start > 2500) {
      out.length = start;
      out.push([path.slice(), b]);
    }
  }
  visit(before,after);
  return out;
}

export function applyChanges(original, edits) {
  const owned = new WeakSet();
  const valid = condition => { if (!condition) throw Error('Invalid change set. Reload the current map.'); };
  valid(Array.isArray(edits) && edits.length <= 5000);
  function copy(value) {
    valid(record(value));
    if (owned.has(value)) return value;
    const clone = Array.isArray(value) ? value.slice() : {...value};
    owned.add(clone);
    return clone;
  }
  let root = original;
  for (const edit of edits) {
    valid(Array.isArray(edit) && [1,2,4].includes(edit.length));
    const [path, value, count, rows] = edit;
    valid(Array.isArray(path) && path.length <= 32);
    if (!path.length && edit.length === 2) { root = value; continue; }
    root = copy(root);
    let at = root;
    for (let i=0; i<path.length; i++) {
      const key = path[i];
      valid(Array.isArray(at) ? Number.isSafeInteger(key) && key>=0 && key<at.length : allowed(key));
      if (i===path.length-1 && edit.length !== 4) {
        if (edit.length===1) { valid(!Array.isArray(at)); delete at[key]; }
        else at[key]=value;
      } else {
        valid(Object.hasOwn(at,key));
        at = at[key] = copy(at[key]);
      }
    }
    if (edit.length===4) {
      valid(Array.isArray(at) && Array.isArray(rows) && Number.isSafeInteger(value) && value>=0 &&
        Number.isSafeInteger(count) && count>=0 && value+count<=at.length);
      const tail = at.slice(value+count);
      at.length=value;
      for (const row of rows) at.push(row);
      for (const row of tail) at.push(row);
    } else valid(path.length>0);
  }
  return root;
}
