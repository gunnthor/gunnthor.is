# gunnthor.is

Personal portfolio for Gunnþór Karl Rafnsson. A quiet, text-led workshop for
maps, useful tools and AI experiments: a brief introduction, real project
screenshots, a small workbench index, and a personal about section. The
canonical domain is `https://www.gunnthor.is`.

## Stack

- Next.js 16 App Router, React 19, strict TypeScript and Tailwind CSS 4.
  The visual system lives in `src/app/globals.css`.
- All routes are prerendered. Project notes use `generateStaticParams`.
- Two small client components: `NavLink` marks the active route and `PlayOnce`
  runs the Iceland dot-map animation once. No new client dependencies.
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
- `src/content/site.ts`: biography, headline and social links. `EMAIL` stays
  `null` until its mailbox has been tested.
- `src/components/HeroMap.tsx`: Iceland dot grid from Natural Earth geography;
  reduced-motion users see the finished shape immediately.
- `src/content/github.json`: repository snapshot from `scripts/sync-github.ts`.

## Guides

- [Design system](docs/portfolio-design-system.md)
- [Research and redesign notes](docs/portfolio-redesign-audit.md)
- [Adding a project](docs/adding-a-project.md)
- [Email forwarding](docs/email-forwarding.md)
