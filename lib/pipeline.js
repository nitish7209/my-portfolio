// lib/pipeline.js — the deploy-pipeline story: one stage per home section.
export const STAGES = [
  { id: "commit",   label: "commit",   section: "hero" },
  { id: "ci",       label: "CI",       section: "experience" },
  { id: "registry", label: "registry", section: "projects" },
  { id: "argocd",   label: "ArgoCD",   section: "stack" },
  { id: "gke",      label: "GKE",      section: "contact" },
];

export function stageForProgress(p) {
  const c = Math.min(1, Math.max(0, p));
  return Math.min(STAGES.length - 1, Math.floor(c * STAGES.length));
}
