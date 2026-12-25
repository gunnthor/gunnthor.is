/**
 * Records the silent screen-recording loops shown on project pages.
 *
 *   npm run clips -- sagas-of-blood-and-fire   record one storyboard
 *   npm run clips                              record every storyboard
 *   npm run clips -- --login                   sign in for signedIn storyboards
 *   npm run clips -- --headed <slug>           record in a visible window
 *
 * Storyboards live in scripts/clips/storyboards.ts. Each run writes
 * public/clips/<slug>-<yyyymmdd>.mp4 (H.264) and .webm (AV1), replaces the
 * previous dated pair, writes the poster to src/content/shots/<slug>-clip.webp
 * and prints the path of a contact sheet (one frame every half second) to
 * review for personal data before anything is committed. Register a new clip
 * in src/content/clips.ts.
 *
 * Needs Google Chrome and ffmpeg (`winget install --id Gyan.FFmpeg -e`). Set
 * FFMPEG to its full path if it is not on PATH. The signed-in profile lives
 * outside the repository, under %LOCALAPPDATA%\gunnthor-clips.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import { createKit, cursorScript, sleep, storageScript, styleScript, type Kit, type Storyboard } from "./clips/kit.ts";
import { storyboards } from "./clips/storyboards.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CLIPS_DIR = join(ROOT, "public", "clips");
const POSTER_DIR = join(ROOT, "src", "content", "shots");
const PROFILE = join(process.env.LOCALAPPDATA ?? join(homedir(), ".cache"), "gunnthor-clips", "profile");
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";

/** CSS viewport, the same as the screenshots. */
const VIEW = { width: 1440, height: 900 };
/** Captured at 2× and scaled down, so text stays crisp. */
const SCALE = 2;
const OUT = { width: 1920, height: 1200, fps: 30 };
/** Seconds of the end crossfaded into the start, so the loop has no seam. */
const LOOP_FADE = 0.4;
const BUDGET = { mp4: 4 * 1024 * 1024, webm: 3 * 1024 * 1024 };
/** Standard HD video colour: BT.709, limited range. */
const COLOUR_TAGS = "setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709";
const COLOUR_ARGS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];

type Frame = { file: string; t: number };
type Capture = { frames: Frame[]; start: number; end: number };

function ffmpeg(args: string[]) {
  execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, SVT_LOG: "1" } });
}

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

function today() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return { stamp: `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`, iso: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` };
}

async function open(storyboard: Storyboard, headed: boolean): Promise<{ context: BrowserContext; browser?: Browser }> {
  const args = [`--force-device-scale-factor=${SCALE}`, `--window-size=${VIEW.width},${VIEW.height}`, "--hide-scrollbars", "--mute-audio"];
  const launch = { channel: "chrome", headless: !headed, args };
  const page = { viewport: null, locale: "en-GB", timezoneId: "Atlantic/Reykjavik" };
  if (storyboard.signedIn) return { context: await chromium.launchPersistentContext(PROFILE, { ...launch, ...page }) };
  const browser = await chromium.launch(launch);
  return { browser, context: await browser.newContext(page) };
}

/** Resizes the window until the page sees exactly VIEW at SCALE. */
async function fitViewport(page: Page) {
  const measure = () => page.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio }));
  let inner = await measure();
  if (inner.w !== VIEW.width || inner.h !== VIEW.height) {
    const cdp = await page.context().newCDPSession(page);
    const { windowId, bounds } = await cdp.send("Browser.getWindowForTarget");
    await cdp.send("Browser.setWindowBounds", {
      windowId,
      bounds: { width: (bounds.width ?? VIEW.width) + VIEW.width - inner.w, height: (bounds.height ?? VIEW.height) + VIEW.height - inner.h },
    });
    await cdp.detach();
    await sleep(400);
    inner = await measure();
  }
  if (inner.w !== VIEW.width || inner.h !== VIEW.height || inner.dpr !== SCALE) {
    throw new Error(`Viewport is ${inner.w}×${inner.h} at ${inner.dpr}×, expected ${VIEW.width}×${VIEW.height} at ${SCALE}×`);
  }
}

async function capture(page: Page, storyboard: Storyboard, kit: Kit, dir: string): Promise<Capture> {
  const cdp = await page.context().newCDPSession(page);
  const frames: Frame[] = [];
  const writes: Promise<void>[] = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    void cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const file = join(dir, `f${String(frames.length + 1).padStart(5, "0")}.jpg`);
    frames.push({ file, t: (metadata.timestamp ?? Date.now() / 1000) * 1000 });
    writes.push(writeFile(file, Buffer.from(data, "base64")));
  });
  const start = Date.now();
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: VIEW.width * SCALE, maxHeight: VIEW.height * SCALE, everyNthFrame: 1 });
  await storyboard.play(page, kit);
  await kit.home();
  await kit.hold(700);
  const end = Date.now();
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);
  await cdp.detach();
  return { frames, start, end };
}

/** Frames to a near-lossless master at the output size, with the loop seam faded. */
function master(result: Capture, dir: string): { file: string; seconds: number } {
  const { frames, start, end } = result;
  if (frames.length < 10) throw new Error(`Only ${frames.length} frames were captured`);
  const lines = ["ffconcat version 1.0"];
  frames.forEach((frame, i) => {
    const from = i === 0 ? start : frame.t;
    const to = frames[i + 1]?.t ?? end;
    lines.push(`file '${frame.file.replaceAll("\\", "/")}'`, `duration ${Math.max(0.001, (to - from) / 1000).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1)!.file.replaceAll("\\", "/")}'`);
  const list = join(dir, "frames.ffconcat");
  writeFileSync(list, lines.join("\n"));

  const total = (end - start) / 1000;
  const file = join(dir, "master.mkv");
  const graph = [
    // Chrome's JPEG frames are full-range BT.601. Video players expect
    // limited-range BT.709, so convert through RGB and tag the result.
    `[0:v]fps=${OUT.fps},format=gbrp,scale=${OUT.width}:${OUT.height}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv444p,${COLOUR_TAGS},split[a][b]`,
    `[b]trim=0:${LOOP_FADE},setpts=PTS-STARTPTS[head]`,
    `[a]trim=${LOOP_FADE},setpts=PTS-STARTPTS[body]`,
    `[body][head]xfade=transition=fade:duration=${LOOP_FADE}:offset=${(total - 2 * LOOP_FADE).toFixed(3)}[v]`,
  ].join(";");
  ffmpeg(["-f", "concat", "-safe", "0", "-i", list, "-filter_complex", graph, "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "6", "-pix_fmt", "yuv444p", file]);
  for (const frame of frames) rmSync(frame.file);
  return { file, seconds: total - LOOP_FADE };
}

/** Encodes, raising CRF until the file fits its budget. */
function encodeWithin(budget: number, startCrf: number, step: number, maxCrf: number, encode: (crf: number) => string) {
  for (let crf = startCrf; ; crf += step) {
    const file = encode(crf);
    const size = statSync(file).size;
    if (size <= budget || crf + step > maxCrf) return { crf, size };
  }
}

async function record(storyboard: Storyboard, headed: boolean) {
  const { stamp, iso } = today();
  const dir = mkdtempSync(join(tmpdir(), `clip-${storyboard.slug}-`));
  console.log(`\n● ${storyboard.slug}`);

  const { context, browser } = await open(storyboard, headed);
  try {
    await context.addInitScript(cursorScript, storyboard.rest);
    if (storyboard.localStorage) await context.addInitScript(storageScript, storyboard.localStorage);
    if (storyboard.css) await context.addInitScript(styleScript, storyboard.css);
    if (storyboard.init) await context.addInitScript(storyboard.init);

    const page = context.pages()[0] ?? (await context.newPage());
    await fitViewport(page);
    await page.goto(storyboard.url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const kit = createKit(page, storyboard.rest);
    await page.mouse.move(storyboard.rest.x, storyboard.rest.y);
    await storyboard.prepare?.(page, kit);
    await sleep(800);

    const result = await capture(page, storyboard, kit, dir);
    const seconds = (result.end - result.start) / 1000;
    console.log(`  captured ${result.frames.length} frames over ${seconds.toFixed(1)} s (${(result.frames.length / seconds).toFixed(1)} changes a second)`);
    await context.close();

    const { file: source, seconds: length } = master(result, dir);
    mkdirSync(CLIPS_DIR, { recursive: true });
    const mp4 = join(CLIPS_DIR, `${storyboard.slug}-${stamp}.mp4`);
    const webm = join(CLIPS_DIR, `${storyboard.slug}-${stamp}.webm`);

    const h264 = encodeWithin(BUDGET.mp4, storyboard.crf?.h264 ?? 24, 2, 34, (crf) => {
      ffmpeg(["-i", source, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "high", "-pix_fmt", "yuv420p", ...COLOUR_ARGS, "-movflags", "+faststart", "-an", mp4]);
      return mp4;
    });
    const av1 = encodeWithin(Math.min(BUDGET.webm, h264.size), storyboard.crf?.av1 ?? 36, 3, 52, (crf) => {
      ffmpeg(["-i", source, "-c:v", "libsvtav1", "-preset", "5", "-crf", String(crf), "-pix_fmt", "yuv420p", ...COLOUR_ARGS, "-an", webm]);
      return webm;
    });

    const poster = join(POSTER_DIR, `${storyboard.slug}-clip.webp`);
    ffmpeg(["-i", source, "-frames:v", "1", "-c:v", "libwebp", "-quality", "82", poster]);
    const sheet = join(dir, "contact-sheet.png");
    const rows = Math.ceil((length * 2) / 6);
    ffmpeg(["-i", source, "-vf", `fps=2,scale=480:-2,tile=6x${rows}:padding=6:margin=6:color=white`, "-frames:v", "1", sheet]);

    const pattern = new RegExp(`^${storyboard.slug}-\\d{8}\\.(mp4|webm)$`);
    for (const old of readdirSync(CLIPS_DIR)) {
      if (pattern.test(old) && !old.includes(stamp)) {
        rmSync(join(CLIPS_DIR, old));
        console.log(`  removed ${old}`);
      }
    }

    console.log(`  ${length.toFixed(1)} s loop`);
    console.log(`  mp4  ${megabytes(h264.size)} at CRF ${h264.crf}${h264.size > BUDGET.mp4 ? "  (over budget: shorten the storyboard)" : ""}`);
    console.log(`  webm ${megabytes(av1.size)} at CRF ${av1.crf}`);
    console.log(`  poster  src/content/shots/${storyboard.slug}-clip.webp`);
    console.log(`  review  ${sheet}`);
    console.log(`  register in src/content/clips.ts: mp4 "/clips/${storyboard.slug}-${stamp}.mp4", webm "/clips/${storyboard.slug}-${stamp}.webm", captured "${iso}"`);
  } finally {
    await context.close().catch(() => {});
    await browser?.close().catch(() => {});
  }
}

async function login() {
  const urls = Object.values(storyboards)
    .filter((storyboard) => storyboard.signedIn)
    .map((storyboard) => storyboard.url);
  if (urls.length === 0) {
    console.log("No storyboard needs a signed-in session.");
    return;
  }
  const context = await chromium.launchPersistentContext(PROFILE, { channel: "chrome", headless: false, viewport: null, args: ["--window-size=1400,950"] });
  const first = context.pages()[0] ?? (await context.newPage());
  await first.goto(urls[0]!);
  for (const url of urls.slice(1)) await (await context.newPage()).goto(url);
  console.log(`Sign in on each tab of the window that opened, then close the window.\nProfile: ${PROFILE}`);
  await new Promise((resolve) => context.on("close", resolve));
}

const args = process.argv.slice(2);
if (args.includes("--login")) {
  await login();
} else {
  const headed = args.includes("--headed");
  const slugs = args.filter((arg) => !arg.startsWith("--"));
  const chosen = slugs.length ? slugs : Object.keys(storyboards);
  for (const slug of chosen) {
    const storyboard = storyboards[slug];
    if (!storyboard) {
      console.error(`No storyboard for "${slug}". Known: ${Object.keys(storyboards).join(", ")}`);
      process.exitCode = 1;
      continue;
    }
    await record(storyboard, headed || Boolean(storyboard.headed));
  }
}
