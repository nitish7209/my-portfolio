export function pickQuality({ webgl, reducedMotion, coarsePointer, cores, saveData }) {
  if (!webgl || reducedMotion || saveData) return "static";
  if (coarsePointer || cores <= 4) return "low";
  return "high";
}
