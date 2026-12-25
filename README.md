# gunnthor.is

Personal portfolio for Gunnþór Karl Rafnsson. A quiet, text-led workshop for
maps, useful tools and AI experiments: a brief introduction, real project
screenshots and screen recordings, a small workbench index, and a personal
about section. The
canonical domain is `https://www.gunnthor.is`.

## Stack

- Next.js 16 App Router, React 19, strict TypeScript and Tailwind CSS 4.
  The visual system lives in `src/app/globals.css`.
- All routes are prerendered. Project notes use `generateStaticParams`.
- Four small client components: `NavLink` marks the active route, `PlayOnce`
  runs the Iceland dot-map animation once, `DotPlay` turns the dot map into
  a toy (see below), and `ProjectClip` plays a project's screen recording.
  No client dependencies beyond React.
- System sans-serif for reading; self-hosted Newsreader for expressive type and
  Geist Mono for metadata. Font licences live in `src/app/_assets`.
- No CMS, database, tracking or analytics. GitHub metadata is a committed
  snapshot, not a runtime request.

## Commands

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
npm start
npm run sync:github
npm run clips
```

## Layout and content

- `src/app/page.tsx`: introduction, selected gallery, compact workbench, about,
  contact. The first selected project gets the feature treatment.
- `src/app/projects/page.tsx`: complete curated index with expandable entries.
- `src/app/projects/[slug]/page.tsx`: project notes and verified decisions.
- `src/content/projects.ts`: single source of truth for curated projects.
  `flagship` and `feature` enter the gallery, `brief` enters the workbench,
  and `null` stays in the full index.
- `src/content/shots.ts`: real screenshots, capture dates, alt text and credits.
- `src/content/clips.ts`: silent screen-recording loops that open the project
  pages of the featured websites, with descriptions and credits. The files
  live in `public/clips` and are made by `scripts/record-clips.ts` from the
  storyboards in `scripts/clips/` (see [Adding a project](docs/adding-a-project.md)).
- `src/content/site.ts`: biography, headline and social links. `EMAIL` stays
  `null` until its mailbox has been tested.
- `src/components/HeroMap.tsx`: Iceland dot grid from Natural Earth geography;
  reduced-motion users see the finished shape immediately.
- `src/components/DotPlay.tsx`, `src/lib/dot-sim.ts`, `src/lib/dot-shapes.ts`:
  visitors can pull the hero dots out of place and rearrange the same dots
  into Iceland, the name, or the map's rows sorted by length. The name is a
  hand-drawn bitmap in `dot-shapes.ts`; the build fails if it ever needs more
  dots than the map has. Feel constants (grab reach, springs, friction) sit at
  the top of `dot-sim.ts`.
- `src/content/github.json`: repository snapshot from `scripts/sync-github.ts`.

## Guides

- [Design system](docs/portfolio-design-system.md)
- [Research and redesign notes](docs/portfolio-redesign-audit.md)
- [Adding a project](docs/adding-a-project.md)
- [Email forwarding](docs/email-forwarding.md)
