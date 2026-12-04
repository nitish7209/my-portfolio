"use client";
// Stack: six equal-size glass panels, one per SKILL_GROUPS group (3×2
// desktop, 2 columns tablet, 1 mobile). Each panel has a mono "// id"
// header and logo chips with the name always visible; chips stagger in on
// scroll and lift on hover.
import { Activity, Cloud, CodeXml, Container, GitBranch, Layers } from "lucide-react";
import Reveal from "../motion/Reveal";
import SectionHeading from "./SectionHeading";
import GlassCard from "../ui/glass-card";
import { SKILL_GROUPS, SKILL_ICONS } from "../../lib/data";

// Faint line-icon watermark per panel (most brand marks here are drawn on
// square tiles, which read as grey blocks when washed out).
const WATERMARK = { cloud: Cloud, k8s: Container, cicd: GitBranch, iac: Layers, observability: Activity, dev: CodeXml };

const GROUPS = SKILL_GROUPS.map(g => ({
  ...g,
  Mark: WATERMARK[g.id] ?? Layers,
  skills: SKILL_ICONS.filter(s => s.group === g.id),
}));

export default function StackSection() {
  return (
    <section id="stack" className="relative isolate overflow-hidden px-4 py-24 sm:px-6 lg:py-32">
      {/* Ambient light for the glass to frost. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-[8%] top-[30%] size-[28rem] rounded-full bg-accent-live/[.07] blur-[110px]" />
        <div className="absolute bottom-[5%] right-[6%] size-[32rem] rounded-full bg-flow/[.08] blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="stack" title="The toolchain behind the uptime.">
          <p className="max-w-sm font-mono text-xs leading-relaxed text-muted-foreground md:text-right">
            {SKILL_ICONS.length} tools · {SKILL_GROUPS.length} layers · all used in production
          </p>
        </SectionHeading>

        <ul className="mt-14 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GROUPS.map(({ Mark, ...g }, gi) => (
            <li key={g.id} className="min-w-0">
              <GlassCard className="group flex h-full flex-col overflow-hidden p-6">
                <Mark
                  aria-hidden="true"
                  strokeWidth={0.75}
                  className="pointer-events-none absolute -right-6 top-1/2 -z-10 size-44 -translate-y-1/2 text-foreground/[.05] transition-colors duration-500 group-hover:text-flow/15"
                />
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-flow">{`// ${g.id}`}</span>
                  <span className="text-muted-foreground">{String(gi + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-3 text-lg font-medium tracking-[-0.02em]">{g.label}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{g.desc}</p>

                {/* Chips anchor to the bottom so every panel in the grid lines
                    up, whatever its tool count. */}

                <Reveal as="ul" y={12} stagger={0.04} className="mt-auto flex flex-wrap gap-1.5 pt-6" aria-label={`${g.label} tools`}>
                  {g.skills.map(s => (
                    <li key={s.id} data-reveal className="skill-chip inline-flex items-center gap-2 rounded-lg py-1 pl-1 pr-2.5">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/70 dark:bg-white/[.06]">
                        {/* Tiny static SVGs: next/image adds nothing here. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/icons/skills/${s.id}.svg`}
                          alt=""
                          data-skill={s.id}
                          width={18}
                          height={18}
                          loading="lazy"
                          decoding="async"
                          className={s.custom ? "size-4" : "size-[18px]"}
                        />
                      </span>
                      <span className="text-[13px] text-foreground/90">{s.name}</span>
                    </li>
                  ))}
                </Reveal>
              </GlassCard>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
