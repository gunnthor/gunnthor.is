import { countX, dotRows, graticule } from "@/lib/dot-map";

/**
 * The hero dots can be arranged three ways. Every arrangement uses the same
 * dots in the same order, so the client can glide any dot from one shape to
 * another:
 *
 * - iceland: the dot map itself (see dot-map.ts).
 * - name: "Gunnþór" drawn with a small hand-made bitmap font.
 * - sorted: every row of the map packed to the left as a bar, and the bars
 *   sorted shortest to longest.
 *
 * The entrance animation starts from a third layout, the same bars left in
 * latitude order, so each dot there only slides sideways.
 */

export type ShapeName = "iceland" | "name" | "sorted";

export type DotShapes = {
  count: number;
  /** Row of each dot on the map, for the staggered entrance animation. */
  rows: number[];
  /** Sideways offset of each dot at the start of the entrance animation. */
  entry: number[];
  /** Flat [x0, y0, x1, y1, ...] positions in the map's viewBox, one list per shape. */
  shapes: Record<ShapeName, number[]>;
  /** The graticule frame. Dragged dots stay inside it. */
  bounds: { left: number; top: number; right: number; bottom: number };
};

/* Two-dot strokes on a 25-row body: ascenders start on row 0, the x-height
   runs from row 7 to the baseline on row 18, and þ descends to row 24. */
const GLYPHS: { top: number; rows: string[] }[] = [
  {
    // G
    top: 0,
    rows: [
      ".#######.",
      "#########",
      "##.....##",
      "##.......",
      "##.......",
      "##.......",
      "##.......",
      "##.......",
      "##.......",
      "##...####",
      "##...####",
      "##.....##",
      "##.....##",
      "##.....##",
      "##.....##",
      "##.....##",
      "##.....##",
      "#########",
      ".#######.",
    ],
  },
  {
    // u
    top: 7,
    rows: [...Array<string>(10).fill("##....##"), "########", ".#######"],
  },
  {
    // n
    top: 7,
    rows: ["#######.", "########", ...Array<string>(10).fill("##....##")],
  },
  {
    // n
    top: 7,
    rows: ["#######.", "########", ...Array<string>(10).fill("##....##")],
  },
  {
    // þ
    top: 0,
    rows: [
      ...Array<string>(7).fill("##......"),
      "#######.",
      "########",
      ...Array<string>(8).fill("##....##"),
      "########",
      "#######.",
      ...Array<string>(6).fill("##......"),
    ],
  },
  {
    // ó
    top: 1,
    rows: [
      ".....##.",
      "....##..",
      "...##...",
      "..##....",
      "........",
      "........",
      ".######.",
      "########",
      ...Array<string>(8).fill("##....##"),
      "########",
      ".######.",
    ],
  },
  {
    // r
    top: 7,
    rows: ["##.####", "#######", "###....", ...Array<string>(9).fill("##.....")],
  },
];

const NAME_ROWS = 25;
const NAME_PITCH = 5.2;
const NAME_GAP = 2;

const round = (value: number) => Math.round(value * 10) / 10;
const byXThenY = (a: readonly [number, number], b: readonly [number, number]) => a[0] - b[0] || a[1] - b[1];

/** Glyph points for the name, centred in the graticule frame. */
function namePoints(): [number, number][] {
  const grid = graticule();
  const columns = GLYPHS.reduce((sum, glyph) => sum + glyph.rows[0]!.length, 0) + NAME_GAP * (GLYPHS.length - 1);
  const left = (grid.left + grid.right) / 2 - ((columns - 1) * NAME_PITCH) / 2;
  const top = (grid.top + grid.bottom) / 2 - ((NAME_ROWS - 1) * NAME_PITCH) / 2;

  const points: [number, number][] = [];
  let column = 0;
  for (const glyph of GLYPHS) {
    const width = glyph.rows[0]!.length;
    glyph.rows.forEach((line, r) => {
      if (line.length !== width) throw new Error(`Name glyph rows must share a width: "${line}"`);
      for (let c = 0; c < width; c++) {
        if (line[c] === "#") points.push([round(left + (column + c) * NAME_PITCH), round(top + (glyph.top + r) * NAME_PITCH)]);
      }
    });
    column += width + NAME_GAP;
  }
  return points;
}

export function buildShapes(): DotShapes {
  const dotsByRow = dotRows();
  /* Bars sorted by length take over the row positions top to bottom, so the
     shortest bar sits in the top row slot and the longest in the bottom one. */
  const slots = dotsByRow.map((row) => row.y);
  const rank = new Map(
    dotsByRow
      .map((row, r) => ({ r, length: row.xs.length }))
      .sort((a, b) => a.length - b.length || a.r - b.r)
      .map(({ r }, slot) => [r, slot] as const),
  );

  const iceland: [number, number][] = [];
  const sorted: number[] = [];
  const rows: number[] = [];
  const entry: number[] = [];
  dotsByRow.forEach((row, r) => {
    row.xs.forEach((x, k) => {
      iceland.push([x, row.y]);
      sorted.push(countX(k), slots[rank.get(r)!]!);
      rows.push(r);
      entry.push(countX(k) - x);
    });
  });
  const count = iceland.length;

  /* There are fewer glyph points than dots, so the surplus dots share points,
     spread evenly through the name. Pairing both lists west to east makes the
     morph read as an orderly sweep: the Westfjords become the G. */
  const glyphs = namePoints();
  if (glyphs.length > count) {
    throw new Error(`The name needs ${glyphs.length} dots but the map only has ${count}. Shrink the glyphs.`);
  }
  const surplus = count - glyphs.length;
  const targets = [...glyphs];
  for (let s = 0; s < surplus; s++) targets.push(glyphs[Math.floor(((s + 0.5) * glyphs.length) / surplus)]!);
  targets.sort(byXThenY);

  const order = iceland.map((_, i) => i).sort((a, b) => byXThenY(iceland[a]!, iceland[b]!));
  const name = new Array<number>(count * 2);
  order.forEach((dot, j) => {
    name[dot * 2] = targets[j]![0];
    name[dot * 2 + 1] = targets[j]![1];
  });

  const grid = graticule();
  return {
    count,
    rows,
    entry,
    shapes: { iceland: iceland.flat(), name, sorted },
    bounds: { left: grid.left, top: grid.top, right: grid.right, bottom: grid.bottom },
  };
}
