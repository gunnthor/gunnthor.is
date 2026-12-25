/**
 * A small spring simulation for the hero dots. It owns every dot's position
 * after the first interaction and writes cx/cy straight to the circles, so
 * React only re-renders when the caption changes. The animation frame loop
 * runs while something moves and stops when everything is at rest.
 *
 * A dot is in one of three states:
 * - anchored: springs to its target in the current shape, leaning a little
 *   towards a hovering mouse;
 * - held: follows the pointer while it is being pulled;
 * - free: was dropped out of place, glides to a stop and stays there.
 *
 * Held and free dots bump into other dots instead of overlapping them.
 * Anchored dots pass through each other, so a reorder never jams.
 */

export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Dots this close to the pointer (viewBox units) follow it fully. */
const CORE = 15;
/** Dots beyond this distance are not grabbed. */
export const GRAB_RADIUS = 32;
/** Grabbed dots with less pull than this spring back on release. */
const HOLD = 0.5;
/** A dot further than this from its target counts as out of place. */
const OUT_OF_PLACE = 3;
/** How far anchored dots lean towards a hovering mouse. */
const LEAN = 4;
/** Closest two dots may sit once one of them has been moved. Dots are 4.8 across. */
const SPACING = 5;
/** How easily each kind of dot gives way when two dots overlap. Held dots
    never give way, so the pointer always wins. */
const GIVE_HELD = 0;
const GIVE_FREE = 1;
const GIVE_ANCHORED = 0.25;

const K_HOME = 140;
const C_HOME = 2 * 0.8 * Math.sqrt(K_HOME);
const K_HELD = 600;
const C_HELD = 2 * 0.9 * Math.sqrt(K_HELD);
/** Velocity decay per second for gliding dots. */
const FRICTION = 7;
/** Share of speed kept when a gliding dot hits the frame. */
const BOUNCE = 0.45;
/** Time for a reorder to sweep from the west edge to the east edge. */
const SWEEP_MS = 380;
const REST_SPEED = 2;
/** An anchored dot this close to its goal, and slow, snaps onto it. */
const SNAP = 0.3;
/** Keep dots fully inside the frame. */
const INSET = 3;
/** Speed kept by two dots that bump, so crowds calm down quickly. */
const CONTACT = 0.85;
/** Dots packed with no room can jostle for ever; stop that this long after the last input. */
const SETTLE_MS = 3000;
/** Golden angle, to push apart dots that sit exactly on top of each other. */
const SPREAD = 2.399963;

type Options = {
  els: SVGCircleElement[];
  start: number[];
  bounds: Bounds;
  onSettle: (displaced: number) => void;
};

export type DotSim = ReturnType<typeof createDotSim>;

export function createDotSim({ els, start, bounds, onSettle }: Options) {
  const n = els.length;
  const px = new Float32Array(n);
  const py = new Float32Array(n);
  const vx = new Float32Array(n);
  const vy = new Float32Array(n);
  /** Place in the current shape. */
  const tx = new Float32Array(n);
  const ty = new Float32Array(n);
  /** Where the dot is heading this frame: its place, a lean, or the pointer. */
  const goalX = new Float32Array(n);
  const goalY = new Float32Array(n);
  /** Position at the start of the frame. */
  const ox = new Float32Array(n);
  const oy = new Float32Array(n);
  /** Position when grabbed, and how strongly the pointer pulls the dot. */
  const gx = new Float32Array(n);
  const gy = new Float32Array(n);
  const pull = new Float32Array(n);
  /** Milliseconds before an anchored dot starts moving to a new target. */
  const delay = new Float32Array(n);
  const free = new Uint8Array(n);
  /** Last values written to the DOM. */
  const wx = new Float32Array(n);
  const wy = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    px[i] = tx[i] = wx[i] = start[i * 2]!;
    py[i] = ty[i] = wy[i] = start[i * 2 + 1]!;
  }

  const minX = bounds.left + INSET;
  const maxX = bounds.right - INSET;
  const minY = bounds.top + INSET;
  const maxY = bounds.bottom - INSET;

  /* A uniform grid of SPACING-sized cells, rebuilt each frame with a counting
     sort, so each loose dot only checks its neighbours. */
  const cols = Math.ceil((maxX - minX) / SPACING) + 1;
  const rows = Math.ceil((maxY - minY) / SPACING) + 1;
  const cellStart = new Int32Array(cols * rows + 1);
  const cellFill = new Int32Array(cols * rows);
  const cellDots = new Int32Array(n);
  const dotCell = new Int32Array(n);
  const give = new Float32Array(n);
  const loose = new Uint8Array(n);
  /** Anchored dots shoved aside by a held dot wait for it to move on. */
  const blocked = new Uint8Array(n);
  /** Dots that touched another dot this frame, and may rest away from their goal. */
  const touching = new Uint8Array(n);

  let raf = 0;
  let last = 0;
  let lastInput = 0;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let tinted = false;
  let hovering = false;
  let hoverX = 0;
  let hoverY = 0;

  const isHeld = (i: number) => dragging && pull[i]! > 0;

  /** Updates a circle. Small moves are batched up unless exact is set. */
  function write(i: number, exact = false) {
    const tolerance = exact ? 0 : 0.05;
    if (Math.abs(px[i]! - wx[i]!) <= tolerance && Math.abs(py[i]! - wy[i]!) <= tolerance) return;
    wx[i] = px[i]!;
    wy[i] = py[i]!;
    els[i]!.setAttribute("cx", px[i]!.toFixed(1));
    els[i]!.setAttribute("cy", py[i]!.toFixed(1));
  }

  function displaced() {
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (Math.hypot(px[i]! - tx[i]!, py[i]! - ty[i]!) > OUT_OF_PLACE) count++;
    }
    return count;
  }

  function clampX(x: number) {
    return Math.min(Math.max(x, minX), maxX);
  }

  function clampY(y: number) {
    return Math.min(Math.max(y, minY), maxY);
  }

  /** Pushes overlapping dots apart. Only pairs with a held or free dot count. */
  function separate() {
    let any = false;
    blocked.fill(0);
    touching.fill(0);
    for (let i = 0; i < n; i++) {
      const held = isHeld(i);
      loose[i] = held || free[i] ? 1 : 0;
      give[i] = held ? GIVE_HELD : free[i] ? GIVE_FREE : GIVE_ANCHORED;
      if (loose[i]) any = true;
    }
    if (!any) return;

    cellStart.fill(0);
    for (let i = 0; i < n; i++) {
      const c = Math.min(cols - 1, Math.floor((px[i]! - minX) / SPACING));
      const r = Math.min(rows - 1, Math.floor((py[i]! - minY) / SPACING));
      dotCell[i] = Math.max(0, r) * cols + Math.max(0, c);
      cellStart[dotCell[i]! + 1]!++;
    }
    for (let c = 1; c < cellStart.length; c++) cellStart[c]! += cellStart[c - 1]!;
    cellFill.set(cellStart.subarray(0, cellFill.length));
    for (let i = 0; i < n; i++) cellDots[cellFill[dotCell[i]!]!++] = i;

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if (!loose[i]) continue;
        const cell = dotCell[i]!;
        const c0 = cell % cols;
        const r0 = (cell - c0) / cols;
        for (let r = Math.max(0, r0 - 1); r <= Math.min(rows - 1, r0 + 1); r++) {
          for (let c = Math.max(0, c0 - 1); c <= Math.min(cols - 1, c0 + 1); c++) {
            const neighbourCell = r * cols + c;
            for (let k = cellStart[neighbourCell]!; k < cellStart[neighbourCell + 1]!; k++) {
              const j = cellDots[k]!;
              // Each loose pair once. Anchored pairs never, and held pairs
              // never either: a pulled clump stretches through itself.
              if (j === i || (loose[j] && j < i) || (!give[i] && !give[j])) continue;
              const dx = px[j]! - px[i]!;
              const dy = py[j]! - py[i]!;
              const d2 = dx * dx + dy * dy;
              if (d2 >= SPACING * SPACING) continue;
              const d = Math.sqrt(d2);
              // Direction from i to j; any fixed direction for dots on the same spot.
              const nx = d < 1e-3 ? Math.cos(i * SPREAD) : dx / d;
              const ny = d < 1e-3 ? Math.sin(i * SPREAD) : dy / d;
              const overlap = SPACING - d;
              const total = give[i]! + give[j]!;
              const mi = (overlap * give[i]!) / total;
              const mj = (overlap * give[j]!) / total;
              px[i] = clampX(px[i]! - nx * mi);
              py[i] = clampY(py[i]! - ny * mi);
              px[j] = clampX(px[j]! + nx * mj);
              py[j] = clampY(py[j]! + ny * mj);
              // Contacts are soft and dead: drop any speed into the other dot,
              // so dots resting against each other stay at rest.
              const vi = vx[i]! * nx + vy[i]! * ny;
              if (vi > 0) {
                vx[i] = vx[i]! - vi * nx;
                vy[i] = vy[i]! - vi * ny;
              }
              const vj = vx[j]! * nx + vy[j]! * ny;
              if (vj < 0) {
                vx[j] = vx[j]! - vj * nx;
                vy[j] = vy[j]! - vj * ny;
              }
              if (give[i]) {
                vx[i] = vx[i]! * CONTACT;
                vy[i] = vy[i]! * CONTACT;
              }
              vx[j] = vx[j]! * CONTACT;
              vy[j] = vy[j]! * CONTACT;
              touching[i] = touching[j] = 1;
              if (!give[i] && !loose[j]) blocked[j] = 1;
            }
          }
        }
      }
    }
  }

  function step(now: number) {
    // The first frame after a kick can carry a timestamp from before it.
    const dt = last < 0 ? 1 / 60 : Math.min(Math.max((now - last) / 1000, 1 / 240), 1 / 30);
    last = now;
    const decay = Math.exp(-FRICTION * dt);
    let moving = false;

    for (let i = 0; i < n; i++) {
      const held = isHeld(i);
      const waiting = !held && !free[i] && delay[i]! > 0;
      let x = px[i]!;
      let y = py[i]!;
      let u = vx[i]!;
      let v = vy[i]!;
      ox[i] = x;
      oy[i] = y;

      let gX = tx[i]!;
      let gY = ty[i]!;
      if (held) {
        gX = gx[i]! + pull[i]! * dragX;
        gY = gy[i]! + pull[i]! * dragY;
      } else if (hovering && !free[i] && !waiting) {
        const hx = hoverX - gX;
        const hy = hoverY - gY;
        const d = Math.hypot(hx, hy);
        if (d > 0.001 && d < GRAB_RADIUS) {
          const t = 1 - d / GRAB_RADIUS;
          const lean = Math.min(LEAN * t * t, d / 2);
          gX += (hx / d) * lean;
          gY += (hy / d) * lean;
        }
      }
      goalX[i] = gX;
      goalY[i] = gY;

      // Free, waiting and blocked dots glide; the rest follow their spring.
      if (!held && (free[i] || waiting || blocked[i])) {
        u *= decay;
        v *= decay;
        if (waiting) delay[i] = delay[i]! - dt * 1000;
      } else {
        const k = held ? K_HELD : K_HOME;
        const c = held ? C_HELD : C_HOME;
        u += (k * (gX - x) - c * u) * dt;
        v += (k * (gY - y) - c * v) * dt;
      }
      x += u * dt;
      y += v * dt;

      if (x < minX || x > maxX) {
        x = clampX(x);
        u = -u * BOUNCE;
      }
      if (y < minY || y > maxY) {
        y = clampY(y);
        v = -v * BOUNCE;
      }
      px[i] = x;
      py[i] = y;
      vx[i] = u;
      vy[i] = v;
    }

    separate();

    for (let i = 0; i < n; i++) {
      const held = isHeld(i);
      const waiting = !held && !free[i] && delay[i]! > 0;
      const fast = vx[i]! * vx[i]! + vy[i]! * vy[i]! > REST_SPEED * REST_SPEED;
      const moved = Math.hypot(px[i]! - ox[i]!, py[i]! - oy[i]!) > REST_SPEED * dt;
      let exact = false;

      // Off its goal with nothing in the way, a dot is still on its way there,
      // however slowly it starts.
      const away = Math.hypot(goalX[i]! - px[i]!, goalY[i]! - py[i]!);
      const pending = away >= SNAP && !touching[i];
      if (held) {
        if (fast || moved || pending) moving = true;
      } else if (waiting) {
        moving = true;
      } else if (free[i]) {
        if (fast || moved) {
          moving = true;
        } else {
          vx[i] = vy[i] = 0;
          // Dropped almost where it belongs: let it click back into place.
          if (Math.hypot(px[i]! - tx[i]!, py[i]! - ty[i]!) <= OUT_OF_PLACE) {
            free[i] = 0;
            moving = true;
          }
        }
      } else if (!fast && away < SNAP) {
        px[i] = goalX[i]!;
        py[i] = goalY[i]!;
        vx[i] = vy[i] = 0;
        exact = true;
      } else if (fast || moved || (pending && !blocked[i])) {
        moving = true;
      }
      write(i, exact);
    }

    if (moving && now - lastInput < SETTLE_MS) {
      raf = requestAnimationFrame(step);
    } else {
      raf = 0;
      if (!dragging) onSettle(displaced());
    }
  }

  function kick() {
    lastInput = performance.now();
    if (raf) return;
    last = -1;
    raf = requestAnimationFrame(step);
  }

  return {
    /** Picks up the dots around a point. Returns how many will follow the pointer. */
    grab(x: number, y: number) {
      let held = 0;
      hovering = false;
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(px[i]! - x, py[i]! - y);
        if (d >= GRAB_RADIUS) {
          pull[i] = 0;
          continue;
        }
        const t = d <= CORE ? 1 : 1 - (d - CORE) / (GRAB_RADIUS - CORE);
        pull[i] = t * t * (3 - 2 * t);
        gx[i] = px[i]!;
        gy[i] = py[i]!;
        if (pull[i]! >= HOLD) held++;
      }
      dragging = true;
      tinted = false;
      dragX = dragY = 0;
      return held;
    },

    /** Moves the grabbed dots by an offset from where they were picked up. */
    drag(dx: number, dy: number) {
      // Darken the dots that will stay with the pointer once it really moves.
      if (!tinted) {
        tinted = true;
        for (let i = 0; i < n; i++) if (pull[i]! >= HOLD) els[i]!.classList.add("is-held");
      }
      dragX = dx;
      dragY = dy;
      kick();
    },

    /**
     * Lets go. Strongly pulled dots stay where they land and the rest spring
     * back. A cancelled pull, such as a swipe the browser turned into a page
     * scroll, puts every dot back.
     */
    release(reduceMotion: boolean, cancelled = false) {
      dragging = false;
      for (let i = 0; i < n; i++) {
        if (pull[i] === 0) continue;
        els[i]!.classList.remove("is-held");
        if (pull[i]! >= HOLD && !cancelled) free[i] = 1;
        if (reduceMotion) {
          vx[i] = vy[i] = 0;
          if (!free[i]) {
            px[i] = tx[i]!;
            py[i] = ty[i]!;
            write(i, true);
          }
        }
        pull[i] = 0;
      }
      // Count now so the caption answers at once; settling recounts.
      if (!cancelled) onSettle(displaced());
      kick();
    },

    /** Leans nearby dots towards a hovering mouse, or lets them go with null. */
    hover(point: { x: number; y: number } | null) {
      if (dragging) return;
      if (!point && !hovering) return;
      hovering = point !== null;
      if (point) {
        hoverX = point.x;
        hoverY = point.y;
      }
      kick();
    },

    /** Sends every dot to a new shape, sweeping west to east. */
    arrange(points: number[], reduceMotion: boolean) {
      dragging = false;
      const span = bounds.right - bounds.left;
      for (let i = 0; i < n; i++) {
        tx[i] = points[i * 2]!;
        ty[i] = points[i * 2 + 1]!;
        free[i] = 0;
        if (pull[i]) els[i]!.classList.remove("is-held");
        pull[i] = 0;
        if (reduceMotion) {
          delay[i] = 0;
          px[i] = tx[i]!;
          py[i] = ty[i]!;
          vx[i] = vy[i] = 0;
          write(i, true);
        } else {
          delay[i] = (SWEEP_MS * (tx[i]! - bounds.left)) / span;
        }
      }
      if (!reduceMotion) kick();
    },

    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
