// lib/tags.js
// Fit a tag list on one line without measuring the DOM: each chip costs its
// text length plus ~3 characters of padding/gap, and a "+N" chip costs ~4.
// Deterministic, so the static HTML and the hydrated page match.
export function fitTags(tags = [], { budget = 34, max = 5 } = {}) {
  const shown = [];
  let used = 0;
  for (let i = 0; i < tags.length && shown.length < max; i++) {
    const cost = tags[i].length + 3;
    const reserve = i < tags.length - 1 ? 4 : 0; // room for "+N" if more follow
    if (shown.length && used + cost + reserve > budget) break;
    shown.push(tags[i]);
    used += cost;
  }
  return { shown, more: tags.length - shown.length };
}
