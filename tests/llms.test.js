import { it, expect } from "vitest";
import { GET } from "../app/llms.txt/route";

it("llms.txt is DevOps-first, gmail, single CV, no Backend CV", async () => {
  const body = await GET().text();
  expect(body).toMatch(/> DevOps Engineer\./);
  expect(body).toContain("nitish.kumar.cs57@gmail.com");
  expect(body).toContain("/resume/Nitish_Kumar_DevOps_CV.pdf");
  expect(body).not.toMatch(/Backend_CV|calendar/i);
});
