"use client";
// components/NavBar.jsx
//
// Floating glass pill (top-3 + h-12 = the 60px the shell reserves). Route
// links with a sliding indicator, the theme toggle and a direct-download CV
// link. Hides on scroll down, shows on scroll up; stays put while the mobile
// menu is open and while a pipeline-rail click is scrolling the page.
//
// The indicator is an absolutely positioned pill measured from the active
// link and moved with a CSS transform transition, not Motion's layoutId:
// layoutId needs domMax, which must stay out of every page's initial bundle,
// and this nav loads on every page. No Motion in this file at all.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { lockScroll } from "./SmoothScroll";
import { RESUME, ROUTES } from "../lib/site";

const LINKS = [ROUTES.about, ROUTES.projects, ROUTES.designs];
const MENU_LINKS = [ROUTES.home, ...LINKS];

const isActive = (pathname, href) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

// Event other components dispatch to keep the nav shown during a scroll they
// started (detail: milliseconds). Used by PipelineRail.
export const NAV_HOLD_EVENT = "nav:hold";

const SHOW_ABOVE = 80;  // always shown near the top
const THRESHOLD  = 12;  // px of travel in one direction before toggling

export default function NavBar() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [open, setOpen]     = useState(false);
  // Close the menu on any route change, including browser Back/Forward, so
  // the new page's <main> is never left inert (state adjusted during render).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    if (open) setOpen(false);
  }

  const listRef      = useRef(null);
  const indicatorRef = useRef(null);
  const openRef      = useRef(false);
  const menuRef      = useRef(null);
  const menuButtonRef = useRef(null);

  // ── Sliding indicator ─────────────────────────────────────────────────
  const placeIndicator = useCallback(() => {
    const list = listRef.current;
    const pill = indicatorRef.current;
    if (!list || !pill) return;
    const active = list.querySelector("[aria-current='page']");
    if (!active) {
      pill.style.opacity = "0";
      return;
    }
    pill.style.width     = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
    pill.style.opacity   = "1";
  }, []);

  useLayoutEffect(() => {
    placeIndicator();
  }, [pathname, placeIndicator]);

  useEffect(() => {
    const list = listRef.current;
    const pill = indicatorRef.current;
    if (!list || !pill) return;
    // First placement is instant; later moves slide.
    const raf = requestAnimationFrame(() => pill.classList.add("transition-[transform,width,opacity]"));
    // Re-measure when the font swaps in or the layout changes.
    const ro = new ResizeObserver(placeIndicator);
    ro.observe(list);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [placeIndicator]);

  // ── Hide on scroll down, show on scroll up ───────────────────────────
  useEffect(() => {
    let lastY = window.scrollY;
    let travel = 0;
    let holdUntil = 0;

    const onHold = e => {
      holdUntil = performance.now() + (Number(e.detail) || 1500);
      travel = 0;
      setHidden(false);
    };
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (openRef.current || performance.now() < holdUntil) { travel = 0; return; }
      if (y < SHOW_ABOVE) { travel = 0; setHidden(false); return; }
      travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
      if (travel > THRESHOLD) setHidden(true);
      else if (travel < -THRESHOLD) setHidden(false);
    };
    // One measurement per frame, however many scroll events fire.
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(NAV_HOLD_EVENT, onHold);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(NAV_HOLD_EVENT, onHold);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Lets fixed elements that sit under the nav (the home progress bar)
  // follow it up when it hides.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-nav-hidden", hidden && !open);
  }, [hidden, open]);

  // ── Mobile menu ───────────────────────────────────────────────────────
  useEffect(() => {
    openRef.current = open;
    if (!open) return undefined;
    const root = document.documentElement;
    const button = menuButtonRef.current;
    lockScroll(true);               // Lenis (desktop)
    root.style.overflow = "hidden"; // native scroll (touch, no Lenis)
    // Only the pill and the menu stay interactive; focus moves into the menu.
    const background = () => document.querySelectorAll("main, footer");
    background().forEach(el => el.setAttribute("inert", ""));
    menuRef.current?.querySelector("a")?.focus({ preventScroll: true });
    const onKey = e => { if (e.key === "Escape") setOpen(false); };
    const mq = window.matchMedia("(min-width: 640px)");
    const onWide = () => { if (mq.matches) setOpen(false); };
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => {
      // The loader holds the scroll lock until it finishes; leave it to it.
      if (!document.querySelector(".site-loader")) lockScroll(false);
      root.style.overflow = "";
      background().forEach(el => el.removeAttribute("inert"));
      button?.focus({ preventScroll: true });
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [open]);

  const close = () => setOpen(false);
  const shown = !hidden || open;

  return (
    <>
      <header
        className={`pointer-events-none fixed inset-x-0 top-3 z-[100] flex justify-center px-4 transition-transform duration-300 ease-out focus-within:translate-y-0 motion-reduce:transition-none ${
          shown ? "translate-y-0" : "-translate-y-[calc(100%+0.75rem+2px)]"
        }`}
      >
        <nav
          aria-label="Main"
          className="glass pointer-events-auto flex h-12 w-full max-w-md items-center gap-1 rounded-full py-1.5 pl-1.5 pr-1.5 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.35)] sm:w-auto sm:max-w-none"
        >
          <Link
            href="/"
            onClick={close}
            aria-label="NK, Nitish Kumar, home"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold tracking-tight text-background"
          >
            NK
          </Link>

          <div ref={listRef} className="relative ml-1 hidden items-center sm:flex">
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-full bg-flow/10 opacity-0 ring-1 ring-inset ring-flow/30 duration-300 ease-out motion-reduce:transition-none"
            />
            {LINKS.map(r => {
              const active = isActive(pathname, r.path);
              return (
                <Link
                  key={r.path}
                  href={r.path}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-full px-3.5 py-2 text-sm transition-colors ${
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r.label}
                </Link>
              );
            })}
          </div>

          <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-border sm:block" />

          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            <a
              href={RESUME.file}
              download
              aria-label="Download DevOps CV"
              className="flex h-9 items-center rounded-full bg-foreground px-3.5 font-mono text-xs font-medium text-background transition-opacity hover:opacity-85"
            >CV ↓</a>
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen(o => !o)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/[.05] dark:hover:bg-white/[.08] sm:hidden"
            >
              <Menu aria-hidden="true" className={`absolute size-[18px] transition-[opacity,transform] duration-200 motion-reduce:transition-none ${open ? "rotate-90 opacity-0" : ""}`} />
              <X    aria-hidden="true" className={`absolute size-[18px] transition-[opacity,transform] duration-200 motion-reduce:transition-none ${open ? "" : "-rotate-90 opacity-0"}`} />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu: full-screen overlay under the pill, links stagger in. */}
      <div
        ref={menuRef}
        id="site-menu"
        inert={!open}
        className={`fixed inset-0 z-[95] bg-background/95 backdrop-blur-xl transition-opacity duration-300 motion-reduce:transition-none sm:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <nav aria-label="Mobile" className="flex h-full flex-col justify-center px-6 pb-16 pt-24">
          <p
            className={`mb-6 font-mono text-xs text-flow-ink transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
          >
            {"// navigate"}
          </p>
          <ul className="flex flex-col gap-1">
            {MENU_LINKS.map((r, i) => {
              const active = isActive(pathname, r.path);
              return (
                <li key={r.path}>
                  <Link
                    href={r.path}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    style={{ transitionDelay: open ? `${80 + i * 60}ms` : "0ms" }}
                    className={`flex items-baseline gap-4 py-2 text-5xl font-medium tracking-[-0.04em] transition-[opacity,transform] duration-500 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none ${
                      open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
                    } ${active ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    <span className="font-mono text-xs tracking-normal text-flow-ink">{String(i + 1).padStart(2, "0")}</span>
                    {r.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </>
  );
}
