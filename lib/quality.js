// Hero quality tier: "high" (bloom, all pods), "low" (no bloom, fewer pods,
// dpr <= 1.5) or "static" (SVG poster only, three.js never downloads).
// Software WebGL (SwiftShader, llvmpipe: blocklisted GPUs, VMs) renders the
// scene on the CPU and janks the main thread, so it gets the poster.
// Touch devices stay on "low": Lighthouse mobile scores 99-100 with it (Task
// 11); switch coarsePointer to "static" if that ever drops under 85.
export function pickQuality({ webgl, softwareGL = false, reducedMotion, coarsePointer, cores, saveData }) {
  if (!webgl || softwareGL || reducedMotion || saveData) return "static";
  if (coarsePointer || cores <= 4) return "low";
  return "high";
}

// True when a WebGL renderer string names a CPU rasteriser.
export function isSoftwareRenderer(renderer = "") {
  return /swiftshader|llvmpipe|softpipe|software|basic render driver/i.test(renderer);
}
