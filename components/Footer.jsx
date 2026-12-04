"use client";
// components/Footer.jsx — links, contact and a big name wordmark.
import Link from "next/link";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import { Mail } from "lucide-react";
import { RESUME, ROUTES, SITE } from "../lib/site";

const HEADING = "mb-4 font-mono text-xs text-muted-foreground";
const LINK    = "inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground";

const ELSEWHERE = [
  { label: "LinkedIn", href: SITE.linkedin, Icon: FaLinkedin, external: true },
  { label: "GitHub",   href: SITE.github,   Icon: FaGithub,   external: true },
  { label: SITE.email, href: `mailto:${SITE.email}`, Icon: Mail },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border">
      <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <p className="font-mono text-xs text-flow-ink">{"// nitish.yaml"}</p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {SITE.jobTitle}. {SITE.location}.
            </p>
          </div>

          <nav aria-label="Footer">
            <p className={HEADING}>Pages</p>
            <ul className="flex flex-col gap-2.5">
              {Object.values(ROUTES).map(r => (
                <li key={r.path}><Link href={r.path} className={LINK}>{r.label}</Link></li>
              ))}
              <li><a href={RESUME.file} download className={LINK}>{RESUME.label} ↓</a></li>
            </ul>
          </nav>

          <div>
            <p className={HEADING}>Elsewhere</p>
            <ul className="flex flex-col gap-2.5">
              {ELSEWHERE.map(({ label, href, Icon, external }) => (
                <li key={href}>
                  <a
                    href={href}
                    className={`${LINK} break-all`}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Link
          href="/"
          aria-label={`${SITE.name}, home`}
          className="mt-16 block select-none whitespace-nowrap bg-gradient-to-b from-foreground to-foreground/25 bg-clip-text pb-[0.06em] text-[clamp(3rem,13vw,10.5rem)] font-medium leading-[0.9] tracking-[-0.06em] text-transparent"
        >
          {SITE.name}
        </Link>

        <div className="mt-6 flex flex-col gap-2 border-t border-border py-6 font-mono text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span suppressHydrationWarning>© {new Date().getFullYear()} {SITE.name}</span>
          <span>Built with Next.js, Three.js &amp; GSAP</span>
        </div>
      </div>
    </footer>
  );
}
