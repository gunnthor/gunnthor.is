/**
 * One storyboard per featured website. Each is a short, silent sequence of
 * the project's main features that ends where it began, so the clip loops.
 *
 * Only projects in the homepage gallery get a clip (Gunnþór's rule, December
 * 2026): no clips for desktop programs or for projects outside the gallery.
 *
 * Selectors come from the live sites. When a site changes, update its
 * storyboard, record again and review the contact sheet before committing.
 */

import type { Storyboard } from "./kit.ts";

const sagas: Storyboard = {
  slug: "sagas-of-blood-and-fire",
  url: "https://map.gunnthor.is/",
  // English interface (geo-IP defaults to Icelandic), no welcome card,
  // satellite base map.
  localStorage: { "iceland-map-lang": "en", "sagas-welcomed": "1", "battlemap-style": "satellite" },
  rest: { x: 1210, y: 650 },
  async prepare(page) {
    await page.getByRole("button", { name: /^Njálsbrenna,/ }).waitFor();
    await page.waitForLoadState("networkidle");
  },
  async play(page, kit) {
    await kit.hold(900);
    await kit.click(page.getByRole("button", { name: /^Njálsbrenna,/ }));
    await kit.hold(2700);
    await kit.click(page.getByRole("button", { name: /^Later:/ }));
    await kit.hold(2400);
    await kit.click(page.getByRole("button", { name: "Close the story" }));
    await kit.hold(300);
    await kit.click(page.getByRole("button", { name: "Show all of Iceland" }));
    await kit.hold(800);
    await kit.click(page.getByRole("button", { name: "Sturlung Age", exact: true }));
    await kit.hold(1800);
    await kit.click(page.getByRole("button", { name: "Layers" }));
    await kit.hold(500);
    await kit.click(page.getByRole("radio", { name: /1590 map/ }));
    await kit.hold(2200);
    await kit.click(page.getByRole("radio", { name: /Satellite/ }));
    await kit.hold(500);
    await kit.click(page.getByRole("button", { name: "Layers" }));
    await kit.hold(300);
    await kit.click(page.getByRole("button", { name: "All eras", exact: true }));
    await kit.hold(700);
  },
};

/** Waits until SpinPage has finished a spin and its winner reveal. */
const spinSettled = "typeof phase !== 'undefined' && phase === 'ready' && !isSpinning && !isBusy";

const spinpage: Storyboard = {
  slug: "spinpage",
  url: "https://www.ruglad.com/",
  // A table of sample names with two seats already drafted. Twists are off
  // so the run is the same every time; the random generator is seeded below.
  localStorage: {
    spinpage: JSON.stringify({
      v: 2,
      names: ["Kári", "Embla", "Bjarki", "Hekla", "Ari", "Dísa", "Jón", "Sigga"],
      draftOrder: [
        { name: "Óli", color: "#d4af37" },
        { name: "Rósa", color: "#d4af37" },
      ],
      undoStack: [
        { name: "Óli", color: "#d4af37" },
        { name: "Rósa", color: "#d4af37" },
      ],
      winnerSlots: 3,
      nameColors: {},
      powerUpsEnabled: false,
      windBackEnabled: false,
      goblinEnabled: false,
      noisEnabled: false,
      panicEnabled: false,
      popOffEnabled: false,
      soundOn: false,
      calmPref: false,
    }),
  },
  init() {
    let seed = 11;
    Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  },
  rest: { x: 1010, y: 700 },
  async prepare(page) {
    await page.getByRole("button", { name: "Spin", exact: true }).waitFor();
    await page.waitForLoadState("networkidle");
  },
  async play(page, kit) {
    await kit.hold(800);
    // Grab the right-hand side of the wheel and fling it clockwise.
    await kit.flick({ x: 840, y: 320 }, { x: 860, y: 600 }, 200);
    await kit.hold(600);
    await page.waitForFunction(spinSettled, null, { polling: 100, timeout: 30_000 });
    await kit.hold(1400);
    // Put the pick back, so the table ends as it began.
    await kit.click(page.locator("button.ctrl-btn").first());
    await kit.hold(1200);
  },
};

const nafnaval: Storyboard = {
  slug: "nafnaval",
  url: "https://nafn.gunnthor.is/",
  rest: { x: 1320, y: 640 },
  async prepare(page) {
    await page.getByPlaceholder(/Leitaðu/).waitFor();
    await page.waitForLoadState("networkidle");
  },
  async play(page, kit) {
    await kit.hold(900);
    await kit.click(page.getByPlaceholder(/Leitaðu/));
    await kit.type("guð", 140);
    await kit.hold(900);
    await kit.click(page.getByRole("button", { name: /^Kvenmannsnöfn:/ }));
    await kit.hold(1300);
    await kit.click(page.locator("main a", { hasText: "Guðrún" }).first());
    await page.waitForURL(/\/nafn\/gudrun/);
    await kit.hold(1700);
    await kit.click(page.locator("a.lidur", { hasText: "rún" }));
    await page.waitForURL(/\/lidur\/run/);
    await kit.hold(1300);
    await kit.scroll(420, 900);
    await kit.hold(1300);
    await kit.scroll(-420, 700);
    await kit.hold(300);
    await kit.click(page.getByRole("link", { name: "Mannanöfn" }));
    await page.waitForURL("https://nafn.gunnthor.is/");
    await kit.hold(800);
  },
};

const fasteign: Storyboard = {
  slug: "fasteign",
  url: "https://fasteign.gunnthor.is/",
  rest: { x: 230, y: 300 },
  async prepare(page, kit) {
    await page.locator("canvas.maplibregl-canvas").waitFor();
    await page.waitForLoadState("networkidle");
    await kit.hold(1500);
  },
  async play(page, kit) {
    await kit.hold(900);
    // Postcode 105, Hlíðar.
    await kit.click({ x: 650, y: 400 });
    await page.waitForURL(/postcode=105/);
    await kit.hold(2200);
    await kit.click(page.getByRole("button", { name: "5 ár", exact: true }));
    await kit.hold(1700);
    await kit.click(page.getByRole("button", { name: "Hreinsa svæðisval" }));
    await kit.hold(500);
    await kit.click(page.getByRole("button", { name: "12 mán.", exact: true }));
    await kit.hold(900);
    await kit.click(page.getByRole("link", { name: /Hvað fæ ég fyrir peninginn/ }));
    await page.waitForURL(/kaupgeta/);
    await kit.hold(1100);
    const slider = page.locator('input[type="range"]').first();
    const box = (await slider.boundingBox())!;
    const thumb = await slider.evaluate((el) => {
      const input = el as HTMLInputElement;
      return (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
    });
    const y = box.y + box.height / 2;
    await kit.drag({ x: box.x + box.width * thumb, y }, { x: box.x + box.width * (thumb + 0.16), y }, 1100);
    await kit.hold(1200);
    await kit.scroll(640, 1000);
    await kit.hold(1800);
    await kit.scroll(-640, 800);
    await kit.hold(300);
    await kit.click(page.getByRole("link", { name: "Kort", exact: true }));
    await page.waitForURL("https://fasteign.gunnthor.is/");
    await kit.hold(1000);
  },
};

export const storyboards: Record<string, Storyboard> = Object.fromEntries(
  [sagas, fasteign, spinpage, nafnaval].map((storyboard) => [storyboard.slug, storyboard]),
);
