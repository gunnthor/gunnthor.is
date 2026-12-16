# Portfolio research and redesign

Researched 16 December 2026 for a sophisticated, simple personal portfolio that
fits someone building useful software with AI. These are references for
principles, not templates to reproduce.

## References

- [Lee Robinson](https://leerob.com/): a direct personal introduction followed
  by browsable material. Applied the short introduction and clear hierarchy.
- [Rauno Freiberg](https://rauno.me/): a concise identity, project destinations
  and an emphasis on careful craft. Applied restraint and lightweight details.
- [Pieter Levels: projects](https://levels.io/projects/): a concrete catalogue
  of things built, including experiments and candid project context. Applied
  project-first navigation and a compact secondary workbench.
- [Brian Lovin](https://brianlovin.com/): an extremely concise description of
  the person and their work. Applied the principle that a bio need not become
  a long pitch.

## What changed

The previous survey-sheet design used a broad serif layout, a large project
index in the hero, a dark flagship chapter, detailed facts and migration habits
on the homepage. It was thorough but asked for a lot of reading before visitors
could browse the work.

The new personal workshop uses a short introduction, mixed sans/serif type,
evergreen accents and cool off-white surfaces. The Iceland map stays as a
smaller personal signature. A compact gallery brings real projects forward;
the first gets a feature treatment. Smaller projects become simple rows.
Longer decisions, facts and source notes stay on their project pages.

The about and contact sections are shorter and clearer. Existing biography,
project claims, social links, screenshots and credits remain grounded in the
repository. The untested mailbox remains disabled. No employer, invented
metrics, portrait, stock imagery, tracking, or new dependencies were added.
Social previews, favicon and documentation follow the new visual system.

## Verification

Use `npm run typecheck`, `npm run lint` and `npm run build`. All routes remain
prerendered. Review the homepage, project index, project notes and disclosure
links at desktop, tablet and phone widths. Check screenshot crops, type wrapping,
header navigation, current-route markers, focus rings and reduced-motion rules.

The redesign commit deliberately excludes pre-existing edits to
`src/content/projects.ts`, `src/content/github.json`, and the unrelated `darts/`
directory.
