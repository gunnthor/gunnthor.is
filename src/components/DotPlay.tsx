"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PlayOnce } from "@/components/PlayOnce";
import type { DotShapes, ShapeName } from "@/lib/dot-shapes";
import { GRAB_RADIUS, createDotSim, type DotSim } from "@/lib/dot-sim";

const ORDER: ShapeName[] = ["iceland", "name", "sorted"];
const LABELS: Record<ShapeName, string> = { iceland: "Iceland", name: "Gunnþór", sorted: "Sorted" };
/** A press that moves less than this (CSS px) and ends quickly is a tap.
    Fingers get more room, and the browser time to claim vertical scrolls. */
const TAP_SLOP = 6;
const TOUCH_SLOP = 12;
const TAP_MS = 500;

type Press = {
  id: number;
  x: number;
  y: number;
  clientX: number;
  clientY: number;
  scrollY: number;
  time: number;
  moved: boolean;
};

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The hero dot map as a toy. Visitors can pull dots out of place and they stay
 * where they are dropped; tapping the map or choosing a shape glides every dot
 * into Iceland, the name, or a count by latitude. The server-rendered markup
 * is the finished map, so it reads the same without JavaScript.
 */
export function DotPlay({
  width,
  height,
  dots,
  km2PerDot,
  children,
}: {
  width: number;
  height: number;
  dots: DotShapes;
  km2PerDot: number;
  /** Static layers drawn under the dots: graticule and coastline. */
  children: React.ReactNode;
}) {
  const [shape, setShape] = useState<ShapeName>("iceland");
  const [displaced, setDisplaced] = useState(0);
  const [live, setLive] = useState(false);
  const [tidied, setTidied] = useState(false);
  const dotsRef = useRef<SVGGElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const simRef = useRef<DotSim | null>(null);
  const pressRef = useRef<Press | null>(null);
  const enteredRef = useRef(false);

  useEffect(() => {
    const group = dotsRef.current;
    if (!group) return;
    const sim = createDotSim({
      els: Array.from(group.querySelectorAll("circle")),
      start: dots.shapes.iceland,
      bounds: dots.bounds,
      onSettle: setDisplaced,
    });
    simRef.current = sim;
    return () => {
      sim.destroy();
      simRef.current = null;
    };
  }, [dots]);

  /* Rendered once: the simulation moves the circles, and React never needs to
     touch them again. */
  const circles = useMemo(() => {
    const { iceland } = dots.shapes;
    return dots.rows.map((row, i) => (
      <circle
        key={i}
        cx={iceland[i * 2]}
        cy={iceland[i * 2 + 1]}
        r="2.4"
        style={{ "--r": row, "--dx": dots.entry[i] } as React.CSSProperties}
      />
    ));
  }, [dots]);

  function arrange(next: ShapeName) {
    const sim = simRef.current;
    if (!sim) return;
    sim.arrange(dots.shapes[next], prefersReducedMotion());
    setShape(next);
    setDisplaced(0);
    setTidied(false);
    setLive(true);
  }

  function tidy() {
    arrange(shape);
    setTidied(true);
    // The button disappears once everything is home, so keep keyboard focus nearby.
    controlsRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }

  /** Hover leans start once the entrance animation has finished. */
  function entranceDone() {
    if (!enteredRef.current) enteredRef.current = live || !dotsRef.current?.getAnimations({ subtree: true }).length;
    return enteredRef.current;
  }

  function toViewBox(event: React.PointerEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM();
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null;
  }

  function moveRing(point: DOMPoint) {
    ringRef.current?.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    const sim = simRef.current;
    const point = toViewBox(event);
    if (!sim || !point || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add("is-pulling");
    pressRef.current = {
      id: event.pointerId,
      x: point.x,
      y: point.y,
      clientX: event.clientX,
      clientY: event.clientY,
      scrollY: window.scrollY,
      time: event.timeStamp,
      moved: false,
    };
    moveRing(point);
    sim.grab(point.x, point.y);
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const point = toViewBox(event);
    if (!point) return;
    moveRing(point);
    const press = pressRef.current;
    if (!press) {
      if (event.pointerType === "mouse" && !prefersReducedMotion() && entranceDone()) simRef.current?.hover(point);
      return;
    }
    if (press.id !== event.pointerId) return;
    if (!press.moved) {
      const slop = event.pointerType === "touch" ? TOUCH_SLOP : TAP_SLOP;
      if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) < slop) return;
      press.moved = true;
      setLive(true);
      setTidied(false);
    }
    simRef.current?.drag(point.x - press.x, point.y - press.y);
  }

  function endPress(event: React.PointerEvent<SVGSVGElement>, cancelled: boolean) {
    const press = pressRef.current;
    if (!press || press.id !== event.pointerId) return;
    pressRef.current = null;
    event.currentTarget.classList.remove("is-pulling");
    // A swipe that scrolled the page was meant for the page, not the dots.
    if (window.scrollY !== press.scrollY) cancelled = true;
    simRef.current?.release(prefersReducedMotion(), cancelled);
    if (!cancelled && !press.moved && event.timeStamp - press.time < TAP_MS) {
      arrange(ORDER[(ORDER.indexOf(shape) + 1) % ORDER.length]!);
    }
  }

  const caption =
    shape === "iceland"
      ? `${dots.count} dots. One place to call home.`
      : shape === "name"
        ? `Same ${dots.count} dots, rearranged.`
        : "The same rows, sorted by length.";

  return (
    <figure className="hero-map">
      <PlayOnce className="hero-map-frame">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="dp-svg"
          aria-hidden="true"
          focusable="false"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => endPress(event, false)}
          onPointerCancel={(event) => endPress(event, true)}
          onLostPointerCapture={(event) => endPress(event, true)}
          onPointerLeave={() => simRef.current?.hover(null)}
        >
          {children}
          <g ref={dotsRef} className={`hm-dots${live ? " is-live" : ""}`}>
            {circles}
          </g>
          <circle ref={ringRef} className="dp-ring" r={GRAB_RADIUS} transform={`translate(${width / 2} ${height / 2})`} />
        </svg>
      </PlayOnce>
      <div ref={controlsRef} className="dp-controls" role="group" aria-label="Arrange the map dots">
        {ORDER.map((name) => (
          <button key={name} type="button" aria-pressed={shape === name} onClick={() => arrange(name)}>
            {LABELS[name]}
          </button>
        ))}
      </div>
      <figcaption>
        <span aria-live="polite">
          <span className="dp-caption">{caption}</span>
          <span className="dp-hint">
            {displaced > 0 ? (
              <>
                {displaced === 1 ? "1 dot" : `${displaced} dots`} out of place.{" "}
                <button type="button" className="dp-tidy" onClick={tidy}>
                  Tidy up
                </button>
              </>
            ) : tidied ? (
              `All ${dots.count} dots back in place.`
            ) : (
              <>
                <span className="dp-touch">Drag sideways to pull the dots. Tap to reorder.</span>
                <span className="dp-mouse">Pull the dots around. Click to reorder.</span>
              </>
            )}
          </span>
        </span>
        <span className="sr-only"> Each dot represents about {km2PerDot} km². Coastline: Natural Earth, public domain.</span>
      </figcaption>
    </figure>
  );
}
