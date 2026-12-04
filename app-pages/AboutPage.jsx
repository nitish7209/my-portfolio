"use client";
// app-pages/AboutPage.jsx
// Story (DevOps-first positioning) beside quick facts, then the contact list.
// Facts come only from lib/data.js, lib/site.js and the experience bank.
import { FaLinkedin, FaGithub } from "react-icons/fa";
import { ArrowUpRight, Download, Mail, Phone } from "lucide-react";
import Reveal from "../components/motion/Reveal";
import SplitText from "../components/motion/SplitText";
import GlassCard from "../components/ui/glass-card";
import { EXPERIENCE } from "../lib/data";
import { RESUME, SITE } from "../lib/site";

const current = EXPERIENCE.find(e => e.current && e.role.includes("DevOps"));

const FACTS = [
  { k: "experience", v: "3 years" },
  { k: "current",    v: `${current.role} · ${current.company}`, live: true },
  { k: "based in",   v: "Dhanbad, India" },
  { k: "open to",    v: "Remote / Bengaluru" },
  { k: "education",  v: "B.Tech Computer Science, RGPV", sub: "2020–2024" },
  { k: "notice",     v: "30 days" },
];

const phoneLabel = SITE.phone.replace(/^\+91(\d{10})$/, "+91 $1");

const CONTACT = [
  { label: "Email",    value: SITE.email,                   href: `mailto:${SITE.email}`, Icon: Mail },
  { label: "Phone",    value: phoneLabel,                   href: `tel:${SITE.phone}`,    Icon: Phone },
  { label: "LinkedIn", value: "in/nitishkweb",              href: SITE.linkedin,          Icon: FaLinkedin, external: true },
  { label: "GitHub",   value: "nitish7209",                 href: SITE.github,            Icon: FaGithub,   external: true },
  { label: "CV",       value: RESUME.label,                 href: RESUME.file,            Icon: Download,   download: true },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-16 sm:px-6 sm:pt-20">
      <header className="max-w-4xl">
        <p className="mb-4 font-mono text-xs text-flow-ink">{"// about"}</p>
        <SplitText
          as="h1"
          by="line"
          className="text-[clamp(2.5rem,7vw,5rem)] font-medium leading-[0.95] tracking-[-0.045em]"
        >
          {"Clusters, pipelines\n& reliability."}
        </SplitText>
      </header>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <Reveal className="flex max-w-2xl flex-col gap-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
          <p data-reveal>
            I&apos;m <span className="text-foreground">{SITE.name}</span>, a {SITE.jobTitle} at Bengaluru-based
            Vizualytic Data Solutions. I build Kubernetes platforms, GitOps pipelines and Terraform-managed
            infrastructure for production services.
          </p>
          <p data-reveal>
            There I automated CI/CD with GitHub Actions for 60% less deployment effort and consistent daily
            releases, run 3+ production services on Kubernetes with Helm, with zero-downtime rollouts and automated
            rollback,
            and cut environment setup from days to under an hour with Terraform. ArgoCD and Argo Workflows keep
            cluster state declarative, with a full audit trail.
          </p>
          <p data-reveal>
            Before that, as a freelance DevOps engineer for CompletumHealth, I cut cloud costs by 50–60%, hardened
            security with least-privilege IAM, centralised secrets and vulnerability scanning, and ran HA
            ClickHouse and Dagster on Kubernetes.
          </p>
          <p data-reveal>
            Full-stack (MERN) development is a secondary strength. The projects page shows both sides.
          </p>
        </Reveal>

        <Reveal>
          <GlassCard className="p-6 sm:p-7">
            <h2 className="mb-5 font-mono text-xs text-muted-foreground">{"// quick facts"}</h2>
            <dl className="divide-y divide-border/70">
              {FACTS.map(f => (
                <div key={f.k} className="grid grid-cols-[6.5rem_1fr] gap-4 py-3 text-sm">
                  <dt className="font-mono text-xs leading-6 text-muted-foreground">{f.k}</dt>
                  <dd className="flex items-center gap-2 text-foreground">
                    {f.live && (
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-accent-live" />
                    )}
                    <span>
                      {f.v}
                      {f.sub && <span className="whitespace-nowrap text-muted-foreground"> · {f.sub}</span>}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </GlassCard>
        </Reveal>
      </div>

      <section aria-labelledby="about-contact" className="mt-24">
        <Reveal>
          <p className="mb-4 font-mono text-xs text-flow-ink">{"// contact"}</p>
          <h2 id="about-contact" className="text-[clamp(2rem,4.5vw,3.25rem)] font-medium leading-none tracking-[-0.04em]">
            Get in touch
          </h2>
        </Reveal>

        <Reveal as="ul" className="mt-10 border-t border-border">
          {CONTACT.map(({ label, value, href, Icon, external, download }) => (
            <li key={label} data-reveal className="border-b border-border">
              <a
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                {...(download ? { download: true } : {})}
                className="group flex items-center gap-4 py-5 transition-colors hover:text-foreground"
              >
                <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-flow-ink" />
                <span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">{label}</span>
                <span className="min-w-0 flex-1 truncate text-base text-foreground sm:text-lg">{value}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
                />
              </a>
            </li>
          ))}
        </Reveal>
      </section>
    </div>
  );
}
