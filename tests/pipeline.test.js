import { it, expect } from "vitest";
import { STAGES, stageForProgress } from "../lib/pipeline";
it("has five stages in deploy order", () => expect(STAGES.map(s => s.id)).toEqual(["commit","ci","registry","argocd","gke"]));
it("maps progress to stages", () => {
  expect(stageForProgress(0)).toBe(0);
  expect(stageForProgress(0.45)).toBe(2);
  expect(stageForProgress(1)).toBe(4);
  expect(stageForProgress(-1)).toBe(0);
  expect(stageForProgress(3)).toBe(4);
});
