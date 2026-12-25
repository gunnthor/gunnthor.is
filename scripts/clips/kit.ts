/**
 * Shared pieces for the screen-recording storyboards: the storyboard type, a
 * drawn cursor (headless Chrome renders none), and pointer helpers that move
 * it at a human pace. See docs/adding-a-project.md, Screen recordings.
 */

import type { Locator, Page } from "playwright-core";

export type Point = { x: number; y: number };
export type Target = Locator | Point;

export type Kit = {
  /** Move the cursor to a target with an eased, slightly curved path. */
  glide: (target: Target, ms?: number) => Promise<void>;
  /** Glide to a target, then press and release. */
  click: (target: Target, options?: { glideMs?: number }) => Promise<void>;
  /** Glide to `from`, hold the button down, glide to `to`, release. */
  drag: (from: Target, to: Target, ms?: number) => Promise<void>;
  /** Press at `from`, accelerate to `to` and let go while still moving. */
  flick: (from: Target, to: Target, ms?: number) => Promise<void>;
  /** Type at a readable pace into whatever has focus. */
  type: (text: string, perCharMs?: number) => Promise<void>;
  /** Scroll the page smoothly by `dy` CSS pixels with the wheel. */
  scroll: (dy: number, ms?: number) => Promise<void>;
  /** Wait, letting the page animate. */
  hold: (ms: number) => Promise<void>;
  /** Glide back to the resting point, where the clip started. */
  home: (ms?: number) => Promise<void>;
};

export type Storyboard = {
  slug: string;
  url: string;
  /** Use the signed-in profile from `npm run clips -- --login`. */
  signedIn?: boolean;
  /** Record in a visible window, for pages that need the GPU (WebGL). */
  headed?: boolean;
  /** Written to localStorage before any page script runs. */
  localStorage?: Record<string, string>;
  /** CSS added to every page, for privacy masks. */
  css?: string;
  /** Runs in every page before its own scripts, for masks that need logic. */
  init?: () => void;
  /** Where the cursor rests at the start and end, so the loop is seamless. */
  rest: Point;
  /** Before recording: dismiss dialogs, wait for tiles. Not in the clip. */
  prepare?: (page: Page, kit: Kit) => Promise<void>;
  /** The recorded sequence. It should end where it started. */
  play: (page: Page, kit: Kit) => Promise<void>;
  /** Starting quality. The recorder raises CRF until the clip fits its budget. */
  crf?: { h264?: number; av1?: number };
};

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Runs in the page. Draws an ordinary arrow cursor in a closed shadow root that
 * follows real mouse events, pulses on press, and keeps its position across
 * full page loads through sessionStorage.
 */
export function cursorScript(rest: Point) {
  const KEY = "__clipCursor";
  let saved: Point = rest;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) saved = JSON.parse(raw) as Point;
  } catch {
    // Storage may be blocked; the rest point will do.
  }

  const host = document.createElement("div");
  host.setAttribute("data-clip-cursor", "");
  host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;contain:strict;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      .c { position: absolute; left: 0; top: 0; will-change: transform; }
      .c svg { display: block; filter: drop-shadow(0 1px 2px rgba(0,0,0,.4)); }
      .p { position: absolute; left: -16px; top: -16px; width: 32px; height: 32px; border-radius: 50%;
           border: 2px solid rgba(255,255,255,.95); box-shadow: 0 0 0 1.5px rgba(0,0,0,.35); opacity: 0; }
      .p.on { animation: p .5s ease-out; }
      @keyframes p { from { opacity: .95; transform: scale(.3); } to { opacity: 0; transform: scale(1.5); } }
    </style>
    <div class="c"><div class="p"></div>
      <svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true">
        <path d="M2 2 L2 24 L7.6 18.8 L11.4 27.4 L15 25.8 L11.3 17.4 L18.8 17.4 Z"
              fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    </div>`;
  const cursor = root.querySelector<HTMLElement>(".c")!;
  const pulse = root.querySelector<HTMLElement>(".p")!;

  const place = (p: Point) => {
    cursor.style.transform = `translate(${p.x - 2}px, ${p.y - 2}px)`;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      // Ignore, as above.
    }
  };
  place(saved);

  addEventListener("mousemove", (e) => place({ x: e.clientX, y: e.clientY }), { capture: true, passive: true });
  addEventListener(
    "mousedown",
    () => {
      pulse.classList.remove("on");
      void pulse.offsetWidth;
      pulse.classList.add("on");
    },
    { capture: true, passive: true },
  );

  // Frameworks may replace the document's children while hydrating; put the
  // cursor back whenever it goes missing.
  const attach = () => {
    if (!host.isConnected) document.documentElement.appendChild(host);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", attach);
  else attach();
  setInterval(attach, 250);
}

/** Runs in the page: writes the storyboard's localStorage entries. */
export function storageScript(entries: Record<string, string>) {
  for (const [key, value] of Object.entries(entries)) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore blocked storage.
    }
  }
}

/** Runs in the page: adds the storyboard's mask CSS. */
export function styleScript(css: string) {
  const style = document.createElement("style");
  style.setAttribute("data-clip-mask", "");
  style.textContent = css;
  const attach = () => {
    if (!style.isConnected) (document.head ?? document.documentElement).appendChild(style);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", attach);
  else attach();
  setInterval(attach, 250);
}

export function createKit(page: Page, rest: Point): Kit {
  let pos: Point = { ...rest };

  async function resolve(target: Target): Promise<Point> {
    if ("x" in target && "y" in target) return target;
    await target.waitFor({ state: "visible", timeout: 15_000 });
    const box = await target.boundingBox();
    if (!box) throw new Error(`No bounding box for ${String(target)}`);
    return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
  }

  async function moveTo(to: Point, ms?: number) {
    const from = { ...pos };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const duration = ms ?? Math.min(1100, Math.max(420, 320 + dist * 0.55));
    // A gentle bow, perpendicular to the path, so it reads as a hand.
    const bow = Math.min(60, dist * 0.08);
    const nx = -dy / dist;
    const ny = dx / dist;
    const start = performance.now();
    for (;;) {
      const t = Math.min(1, (performance.now() - start) / duration);
      const e = easeInOut(t);
      const lift = Math.sin(Math.PI * e) * bow;
      await page.mouse.move(from.x + dx * e + nx * lift, from.y + dy * e + ny * lift);
      if (t >= 1) break;
      await sleep(12);
    }
    pos = { ...to };
  }

  const kit: Kit = {
    async glide(target, ms) {
      await moveTo(await resolve(target), ms);
    },
    async click(target, options) {
      const point = await resolve(target);
      await moveTo(point, options?.glideMs);
      await sleep(140);
      await page.mouse.down();
      await sleep(90);
      await page.mouse.up();
    },
    async drag(from, to, ms = 900) {
      await moveTo(await resolve(from));
      await sleep(120);
      await page.mouse.down();
      await sleep(120);
      await moveTo(await resolve(to), ms);
      await sleep(120);
      await page.mouse.up();
    },
    async flick(from, to, ms = 180) {
      await moveTo(await resolve(from));
      await sleep(150);
      await page.mouse.down();
      await sleep(60);
      const a = { ...pos };
      const b = await resolve(to);
      const start = performance.now();
      for (;;) {
        const t = Math.min(1, (performance.now() - start) / ms);
        await page.mouse.move(a.x + (b.x - a.x) * t * t, a.y + (b.y - a.y) * t * t);
        if (t >= 1) break;
        await sleep(8);
      }
      await page.mouse.up();
      pos = { ...b };
    },
    async type(text, perCharMs = 85) {
      for (const char of text) {
        await page.keyboard.type(char);
        await sleep(perCharMs);
      }
    },
    async scroll(dy, ms = 900) {
      const steps = Math.max(6, Math.round(ms / 16));
      let done = 0;
      for (let i = 1; i <= steps; i++) {
        const next = Math.round(dy * easeInOut(i / steps));
        await page.mouse.wheel(0, next - done);
        done = next;
        await sleep(ms / steps);
      }
    },
    hold: sleep,
    async home(ms) {
      await moveTo(rest, ms);
    },
  };
  return kit;
}
