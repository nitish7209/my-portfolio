import { it, expect } from "vitest";
import { pickQuality } from "../lib/quality";
const base = { webgl: true, reducedMotion: false, coarsePointer: false, cores: 8, saveData: false };
it("high on capable desktop", () => expect(pickQuality(base)).toBe("high"));
it("static without WebGL", () => expect(pickQuality({ ...base, webgl: false })).toBe("static"));
it("static with reduced motion", () => expect(pickQuality({ ...base, reducedMotion: true })).toBe("static"));
it("static on save-data", () => expect(pickQuality({ ...base, saveData: true })).toBe("static"));
it("low on touch", () => expect(pickQuality({ ...base, coarsePointer: true })).toBe("low"));
it("low on ≤4 cores", () => expect(pickQuality({ ...base, cores: 4 })).toBe("low"));
