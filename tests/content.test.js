import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { SITE, RESUME } from "../lib/site";
import { EXPERIENCE, PROJECTS, METRICS, SKILL_ICONS, SKILL_GROUPS, PROJECT_CATEGORIES } from "../lib/data";

describe("identity", () => {
  it("uses the gmail address", () => expect(SITE.email).toBe("nitish.kumar.cs57@gmail.com"));
  it("is DevOps-first", () => expect(SITE.jobTitle).toBe("DevOps Engineer"));
  it("offers only the DevOps CV", () => expect(RESUME.file).toBe("/resume/Nitish_Kumar_DevOps_CV.pdf"));
});

describe("experience", () => {
  it("lists Vizualytic as DevOps Engineer, current", () => {
    expect(EXPERIENCE[0]).toMatchObject({ role: "DevOps Engineer", company: "Vizualytic Data Solutions", period: "Jan 2024 – Present", type: "Full-time", current: true });
  });
  it("lists CompletumHealth as freelance DevOps", () => {
    expect(EXPERIENCE[1]).toMatchObject({ role: "Freelance DevOps Engineer", company: "CompletumHealth", period: "Jul 2023 – Jan 2024", type: "Freelance", current: false });
  });
  it("keeps the freelance MERN entry", () => {
    expect(EXPERIENCE[2]).toMatchObject({ role: "Freelance MERN Stack Developer", type: "Freelance" });
  });
  it("never says MERN Stack Developer at Vizualytic", () => {
    expect(EXPERIENCE.find(e => e.company.startsWith("Vizualytic")).role).not.toMatch(/MERN/);
  });
});

describe("projects", () => {
  const by = slug => PROJECTS.find(p => p.slug === slug);
  it("has unique slugs", () => expect(new Set(PROJECTS.map(p => p.slug)).size).toBe(PROJECTS.length));
  it("only uses known categories", () => {
    const ids = PROJECT_CATEGORIES.map(c => c.id).filter(id => id !== "all");
    PROJECTS.forEach(p => expect(ids).toContain(p.category));
  });
  it("features GCP, Radar, Healthcare, Taskara in order", () => {
    const f = PROJECTS.filter(p => p.featured).sort((a, b) => a.featured - b.featured).map(p => p.slug);
    expect(f).toEqual(["three-tier-gcp-platform", "radar", "healthcare-microservices", "taskara"]);
  });
  it("has case studies for GCP, Radar, the EKS platform and the K8s dashboard", () => {
    expect(PROJECTS.filter(p => p.caseStudy).map(p => p.slug).sort()).toEqual(["healthcare-microservices", "k8s-dashboard", "radar", "three-tier-gcp-platform"]);
  });
  it("describes Calsphere as a placement payout calculator", () => {
    expect(by("calsphere").desc).toBe("Placement payout calculator for consulting firms. Splits each client billing into the consultant's pay, incentives and the consultancy's margin.");
    expect(by("calsphere").desc).not.toMatch(/calendar/i);
    expect(by("calsphere").category).toBe("freelance");
  });
  it("keeps Ts-cloud freelance", () => expect(by("ts-cloud").category).toBe("freelance"));
  it("groups projects into the spec's filter tabs", () => {
    const group = id => PROJECTS.filter(p => p.category === id).map(p => p.slug).sort();
    expect(group("devops")).toEqual(["healthcare-microservices", "k8s-dashboard", "three-tier-gcp-platform"]);
    expect(group("opensource")).toEqual(["radar"]);
    expect(group("fullstack")).toEqual(["aditi-one", "authkit-api", "taskara", "vaculator"]);
    expect(group("freelance")).toEqual(["calsphere", "ts-cloud"]);
  });
  it("leaves no category tab empty", () => {
    PROJECT_CATEGORIES.filter(c => c.id !== "all").forEach(c => expect(PROJECTS.some(p => p.category === c.id)).toBe(true));
  });
  it("uses null, not '#', for missing links", () => PROJECTS.forEach(p => expect(p.live).not.toBe("#")));
  it("adds the two GitHub DevOps projects", () => {
    expect(by("healthcare-microservices")).toMatchObject({ category: "devops", repo: "https://github.com/nitish7209/devops-automation" });
    expect(by("k8s-dashboard")).toMatchObject({ category: "devops", repo: "https://github.com/nitish7209/k8s-dashboard" });
  });
});

describe("metrics", () => {
  it("leads with the 50–60% cost cut credited to freelance CompletumHealth", () => {
    expect(METRICS[0]).toMatchObject({ display: "50–60%", label: "Cloud cost cut", source: "CompletumHealth (freelance)" });
  });
  it("has the three Vizualytic metrics", () => {
    expect(METRICS.slice(1).map(m => m.source)).toEqual(["Vizualytic", "Vizualytic", "Vizualytic"]);
  });
});

describe("skills", () => {
  it("assigns every skill to a declared group", () => {
    const ids = SKILL_GROUPS.map(g => g.id);
    SKILL_ICONS.forEach(s => expect(ids).toContain(s.group));
  });
  it("lists observability tools", () => {
    expect(SKILL_ICONS.filter(s => s.group === "observability").map(s => s.name)).toEqual(expect.arrayContaining(["Prometheus", "Grafana", "Loki"]));
  });
  it("lists the confirmed clouds, AWS included", () => {
    expect(SKILL_ICONS.filter(s => s.group === "cloud").map(s => s.name)).toEqual(expect.arrayContaining(["AWS", "Azure", "GCP"]));
  });
  it("self-hosts an icon for every skill", () => {
    SKILL_ICONS.forEach(s => expect(existsSync(`public/icons/skills/${s.id}.svg`), s.id).toBe(true));
  });
  it("group blurbs stick to sourced claims", () => {
    const desc = Object.fromEntries(SKILL_GROUPS.map(g => [g.id, g.desc]));
    expect(desc.iac).toBe("Terraform-provisioned environments: setup cut from days to under an hour.");
    expect(desc.observability).toBe("Prometheus, Grafana and Loki for metrics and logs.");
    expect(desc.dev).toBe("Full-stack MERN apps delivered for freelance clients.");
  });
});
