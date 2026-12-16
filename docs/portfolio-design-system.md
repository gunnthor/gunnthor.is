# Design system: Personal workshop

The portfolio introduces a person and gets visitors into his work. It uses
quiet surfaces and short, concrete copy, with Iceland as a personal signature.
Screenshots are evidence of the projects rather than decorative backgrounds.

## Colour and typography

| Token | Value | Purpose |
| --- | --- | --- |
| `--paper` | `#fafbf9` | Cool off-white page |
| `--sheet` | `#ffffff` | White surfaces and button text |
| `--ink` | `#202820` | Main text and primary action |
| `--muted` | `#626b62` | Supporting text |
| `--accent` | `#40634a` | Evergreen headings, links, map and focus |
| `--accent-deep` | `#2d4c36` | Contact button |
| `--tint` | `#eef2eb` | Feature project and about background |
| `--rule` | `#dfe4dc` | Decorative dividers |
| `--rule-strong` | `#8a9687` | Link underlines and stronger dividers |

System sans-serif carries the interface and body text. Newsreader, self-hosted
with `next/font/local`, adds a personal note to the second hero line, the lead
project, and selected headings. Geist Mono handles small metadata. This avoids
new assets or dependencies. Reading text is 17px, project descriptions 16px,
controls 14px, and secondary metadata and screenshot attribution 12–13px.

## Composition

The main container is 1120px with responsive gutters of 22–64px. The hero pairs
a two-line introduction with an Iceland dot map. On phones the map is omitted
so the introduction and projects remain the priority. No portrait or avatar.

Selected work uses one full-width feature followed by a two-column screenshot
gallery. At 759px and below it becomes a single column. Screenshots have a
16:10 frame on larger displays and the existing square crop at 640px and below.
Capture dates and original map credits remain visible. Workbench rows connect
to project notes or the corresponding anchored entry in the full index.

The project index and detail routes share the same palette, type and container.
Their longer technical content remains available without crowding the homepage.
The full index keeps native `details` disclosures for projects without notes.

## Interaction and accessibility

- Persistent header, current-route indication, skip link and clear focus rings.
- Links and controls have a minimum height of 44px.
- Native anchors for navigation and native disclosures in the index.
- Descriptive project image alt text; decorative map SVG is hidden from AT.
- Source and live-site links announce that they open a new tab.
- Hover effects are slight: a button lift and a 2.5% screenshot scale.
- The existing map animation runs once; reduced-motion users get the finished
  shape without animation. Route transitions and hover movement also respect
  reduced motion.
- No runtime data fetching, animation library, analytics or tracking.

## Maintenance

See [adding a project](adding-a-project.md). Keep copy grounded in the curated
source. Preserve screenshots, provenance and credits when refreshing assets.
Homepage selection follows `placement`; it never imports every GitHub repo.
