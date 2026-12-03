// lib/format.js
export function formatCounter(value, { prefix = "", suffix = "", progress = 1 } = {}) {
  const p = Math.min(1, Math.max(0, progress));
  return `${prefix}${Math.round(value * p)}${suffix}`;
}
