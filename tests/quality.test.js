import { it, expect } from "vitest";
import { pickQuality, isSoftwareRenderer } from "../lib/quality";
const base = { webgl: true, reducedMotion: false, coarsePointer: false, cores: 8, saveData: false };
it("high on capable desktop", () => expect(pickQuality(base)).toBe("high"));
it("static without WebGL", () => expect(pickQuality({ ...base, webgl: false })).toBe("static"));
it("static with reduced motion", () => expect(pickQuality({ ...base, reducedMotion: true })).toBe("static"));
it("static on save-data", () => expect(pickQuality({ ...base, saveData: true })).toBe("static"));
it("low on touch", () => expect(pickQuality({ ...base, coarsePointer: true })).toBe("low"));
it("static on software WebGL", () => expect(pickQuality({ ...base, softwareGL: true })).toBe("static"));
it("low on ≤4 cores", () => expect(pickQuality({ ...base, cores: 4 })).toBe("low"));
it("detects software renderers", () => {
  expect(isSoftwareRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)")).toBe(true);
  expect(isSoftwareRenderer("llvmpipe (LLVM 15.0.7, 256 bits)")).toBe(true);
  expect(isSoftwareRenderer("Microsoft Basic Render Driver")).toBe(true);
  expect(isSoftwareRenderer("ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)")).toBe(false);
  expect(isSoftwareRenderer("")).toBe(false);
});
