import { it, expect } from "vitest";
import { formatCounter } from "../lib/format";
it("formats the final value", () => expect(formatCounter(60, { prefix: "50–", suffix: "%", progress: 1 })).toBe("50–60%"));
it("formats mid-progress rounded", () => expect(formatCounter(60, { suffix: "%", progress: 0.5 })).toBe("30%"));
it("clamps progress", () => expect(formatCounter(3, { suffix: "+", progress: 2 })).toBe("3+"));
it("starts at zero", () => expect(formatCounter(3, { progress: 0 })).toBe("0"));
