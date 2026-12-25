import type { StaticImageData } from "next/image";
import fasteignPoster from "./shots/fasteign-clip.webp";
import nafnavalPoster from "./shots/nafnaval-clip.webp";
import sagasPoster from "./shots/sagas-of-blood-and-fire-clip.webp";
import spinpagePoster from "./shots/spinpage-clip.webp";

/**
 * Silent screen-recording loops for the project pages of the featured
 * websites, made with `npm run clips` (see docs/adding-a-project.md). Each
 * recording replaces the screenshot at the top of its project page; the
 * homepage keeps the screenshots.
 *
 * Only websites in the homepage gallery get a recording. CS2 waits for a
 * signed-in recording: its public front page shows illustrations, not the app.
 */
export type Clip = {
  /** H.264, plays everywhere. Served from public/clips. */
  mp4: string;
  /** AV1, smaller, used by browsers that support it. */
  webm: string;
  /** The recording's first frame. */
  poster: StaticImageData;
  /** What the clip shows, step by step: the text alternative for a silent video. */
  description: string;
  /** ISO date of recording. */
  captured: string;
  note?: string;
  /** Third-party credit that was visible in the app at recording time. */
  credit?: string;
};

export const clips: Partial<Record<string, Clip>> = {
  "sagas-of-blood-and-fire": {
    mp4: "/clips/sagas-of-blood-and-fire-20261225.mp4",
    webm: "/clips/sagas-of-blood-and-fire-20261225.webm",
    poster: sagasPoster,
    description:
      "On the satellite map of Iceland, the cursor opens Njálsbrenna and its story slides in on a paper panel. It steps forward in time to Grettir's last stand on Drangey and the map flies north to it. The story closes, the map returns to all of Iceland, and choosing the Sturlung Age leaves only that era's conflicts and the seats of the clans. The base map switches to Ortelius's engraving of 1590 and back to satellite, and the era filter is cleared.",
    captured: "2026-12-25",
    credit: "Imagery © Esri, Maxar, Earthstar Geographics · Glaciers © OpenStreetMap contributors",
  },
  fasteign: {
    mp4: "/clips/fasteign-20261225.mp4",
    webm: "/clips/fasteign-20261225.webm",
    poster: fasteignPoster,
    description:
      "On the price map of the Reykjavík capital region, the cursor picks postcode 105 and the market panel shows its median price per square metre and its trend. The period widens to five years, the area is cleared, and the cursor opens the page that asks where homes have sold for a given price. Dragging the maximum price from 75 to 113 million krónur updates the share of comparable sales and the breakdown by municipality, and the cursor returns to the map.",
    captured: "2026-12-25",
    note: "Icelandic interface. Pages open to everyone",
    credit: "©\u00a0OpenStreetMap | Mörk: Reykjavíkurborg / LUKR · Byggt á gögnum frá Byggðastofnun",
  },
  spinpage: {
    mp4: "/clips/spinpage-20261225.mp4",
    webm: "/clips/spinpage-20261225.webm",
    poster: spinpagePoster,
    description:
      "Eight sample names fill the wheel and two seats are already drafted. The cursor grabs the wheel and flings it. It spins, slows and lands on Dísa, confetti falls, a nameplate announces the third pick and the draft board fills her seat. Undo puts her back on the wheel.",
    captured: "2026-12-25",
    note: "Sample names",
  },
  nafnaval: {
    mp4: "/clips/nafnaval-20261225.mp4",
    webm: "/clips/nafnaval-20261225.webm",
    poster: nafnavalPoster,
    description:
      "The cursor types guð into the search box and adds the filter for women's names, and the list narrows as it goes. It opens Guðrún: her meaning, the elements guð and rún with their dictionary source, the declension and how many people carry the name. It follows the element rún to its own page, scrolls through the names built from it, and returns to the start.",
    captured: "2026-12-25",
    note: "Icelandic interface. Counts from Þjóðskrá",
  },
};
