"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Props = {
  mp4: string;
  webm: string;
  poster: string;
  width: number;
  height: number;
  /** Accessible name, e.g. "Screen recording of SpinPage". */
  label: string;
  /** Id of the element holding the step-by-step description. */
  describedBy: string;
};

const noop = () => () => {};
/** False while rendering on the server and hydrating, true afterwards. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

type Connection = { saveData?: boolean };

/**
 * A silent screen-recording loop. Without JavaScript it is a plain video with
 * native controls and the poster frame. With JavaScript it plays only while
 * at least half of it is on screen and the tab is visible, and one button
 * pauses or resumes it. With reduced motion or Save-Data it never starts on
 * its own, and a manual pause is never overridden.
 */
export function ProjectClip({ mp4, webm, poster, width, height, label, describedBy }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  /** "auto" follows the rules above; the others are the visitor's choice. */
  const intent = useRef<"auto" | "paused" | "playing">("auto");
  const hydrated = useHydrated();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = Boolean((navigator as Navigator & { connection?: Connection }).connection?.saveData);
    let inView = false;

    const update = () => {
      const allowed = intent.current === "playing" || (intent.current === "auto" && !reduce.matches && !saveData);
      const wanted = allowed && inView && document.visibilityState === "visible";
      if (wanted && video.paused) void video.play().catch(() => {});
      else if (!wanted && !video.paused) video.pause();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        update();
      },
      { threshold: 0.5 },
    );
    observer.observe(video);

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", update);
    reduce.addEventListener("change", update);
    return () => {
      observer.disconnect();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      intent.current = "playing";
      void video.play().catch(() => {});
    } else {
      intent.current = "paused";
      video.pause();
    }
  };

  return (
    <>
      <video
        ref={ref}
        width={width}
        height={height}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        controls={!hydrated}
        aria-label={label}
        aria-describedby={describedBy}
      >
        <source src={webm} type='video/webm; codecs="av01.0.08M.08"' />
        <source src={mp4} type="video/mp4" />
      </video>
      {hydrated ? (
        <button type="button" className="clip-toggle" onClick={toggle} aria-label={playing ? "Pause the recording" : "Play the recording"}>
          {playing ? (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <rect x="2" y="1.5" width="2.6" height="9" rx="0.6" />
              <rect x="7.4" y="1.5" width="2.6" height="9" rx="0.6" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 1.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L3.9 1.1a.6.6 0 0 0-.9.5Z" />
            </svg>
          )}
          <span aria-hidden="true">{playing ? "Pause" : "Play"}</span>
        </button>
      ) : null}
    </>
  );
}
