/**
 * The curated project index.
 *
 * This is the single source of truth for what the site says about each
 * project. GitHub contributes dates and a few facts through the committed
 * snapshot in github.json (see scripts/sync-github.ts), but ordering, framing,
 * emphasis and every sentence below are editorial decisions.
 *
 * See docs/adding-a-project.md before editing.
 *
 * DRAFT COPY: the prose is a proposal written from the repositories and
 * READMEs, and needs Gunnþór's approval before launch. Every `decisions` entry
 * names the README section it was checked against. Nothing here states an
 * outcome, a metric or a result that is not in the source.
 *
 * This file must stay free of imports so the sync script can load it with
 * plain Node.
 */

export type ProjectStatus = "Live" | "In progress";

/**
 * Where the project appears on the homepage.
 * - flagship: large plate with a screenshot, in the dark "Selected work" band.
 * - feature: half-width inset below the band.
 * - brief: a single text row.
 * - null: only in the project index.
 */
export type Placement = "flagship" | "feature" | "brief" | null;

export type Decision = {
  title: string;
  body: string;
  /** Where the claim can be checked, e.g. "README, Confidence levels". */
  source: string;
};

export type Project = {
  /** URL-safe id, used for /projects/[slug] and anchors. */
  slug: string;
  title: string;
  /** Repository or original name, when it differs from the title. */
  altTitle?: string;
  /** Short noun phrase: what kind of thing this is. */
  kind: string;
  /** One line: what this actually is. */
  tagline: string;
  /** The idea or the problem. */
  summary: string;
  /** What Gunnþór built. */
  built: string;
  /** What makes it interesting: the decision worth reading about. */
  interesting: string;
  /** One sentence pulled from `interesting`, used where space is tight. */
  insight: string;
  /** Main technologies, most significant first. */
  stack: string[];
  status: ProjectStatus;
  /** Optional qualifier shown beside the status. */
  statusNote?: string;
  /** Two to four short, checkable facts. */
  facts: { label: string; value: string }[];
  /** Public source URL, omitted when the repository is private. */
  repo?: string;
  live?: string;
  placement: Placement;
  /**
   * Verified technical decisions. A project gets its own case page at
   * /projects/[slug] only when this is present.
   */
  decisions?: Decision[];
  /** Set to false to keep this repository out of the GitHub metadata sync. */
  syncGithub?: boolean;
};

/**
 * Ranked, strongest first, in the order Gunnþór set in December 2026.
 * Placement follows rank: the top five fill the gallery and the rest are
 * workbench rows, except MemeGuessr, which stays off the homepage (commit
 * 0bb8fcf). SpinPage must stay in the gallery.
 */
export const projects: Project[] = [
  {
    slug: "cs2-performance-analyzer",
    title: "CS2 Performance Analyzer",
    altTitle: "CS2 Performance Analytics",
    kind: "Game analytics",
    tagline:
      "Upload a Counter-Strike 2 match recording and get every round back as a 2D and 3D replay, with statistics and coaching.",
    summary:
      "A scoreboard says how a match ended, but very little about how it went. The demo file holds every round, duel and decision behind the result, if something can turn it into a picture you can learn from.",
    built:
      "A hosted site with Steam sign-in, a demo importer and a background worker. Each match becomes a scoreboard checked against Valve's own, a 2D replay, and a 3D replay inside the map's real walls where you can watch through any player's eyes and see who could see whom. On top sit a read of how the team played each round, coaching across matches on aim, movement, duels, trades, grenades and economy, and an AI coach for single rounds.",
    interesting:
      "Nothing on screen is a guess. A match earns a Verified badge only when its computed scoreboard equals Valve's own, and the coaching is a statistical comparison of a player's own matches with fixed wording, so the same matches always give the same page. The AI coach follows the same rule: it reads the round written out as numbered facts and has to answer by citing them, so every time and figure it shows comes from the replay, not from the model.",
    insight:
      "The AI coach has to answer by citing numbered facts from the replay, so no time or figure on screen is the model's own.",
    stack: ["Next.js", "TypeScript", "three.js", "demoparser2"],
    status: "Live",
    facts: [
      { label: "Input", value: "One demo file per match" },
      { label: "Replay", value: "2D and 3D, with line of sight" },
      { label: "Sign-in", value: "Through Steam's own page" },
    ],
    live: "https://cs.gunnthor.is",
    placement: "flagship",
    decisions: [
      {
        title: "A badge earned by comparison",
        body: "A Valve match gets a Verified badge only when computed kills, assists, deaths, headshots and score match Valve's own summary. Without that comparison, the dashboard does not claim the match is verified.",
        source: "README, What you get",
      },
      {
        title: "The coach has to cite the replay",
        body: "Coaching across matches is arithmetic with fixed text and needs no model. The one AI feature, a coach for a single round, gets the round written out as facts with ids and must answer in a fixed format that names them. Every time and figure on screen is taken from those facts, never from the model's own words. It runs only when asked, and its notes are stored so a round is never paid for twice.",
        source: "ARCHITECTURE.md, D18. Coaching is a statistical comparison, not a model; D23. The AI coach is a model, on request, fed only the app's own facts",
      },
      {
        title: "Duels read at full rate, with real walls",
        body: "Crosshair placement, time to damage, counter-strafing and trade chances need every tick around a fight, and whether anything solid stood between two players. The parser reads those ticks a second time, only around shots, hits and kills, and checks line of sight against the map's own collision shapes. It adds about two seconds to a match.",
        source: "ARCHITECTURE.md, D22. Duels are read from the demo at its full rate, with the map's real line of sight",
      },
      {
        title: "Store counts, calculate rates",
        body: "The database keeps additive counters for each player, match and side. Rates such as average damage per round are calculated from those counters when read, so a short match does not carry the same weight as a long one and formula changes do not require parsing every demo again.",
        source: "ARCHITECTURE.md, D3. Store counters, derive rates",
      },
      {
        title: "The map is made of footsteps",
        body: "The replay never ships Valve's radar artwork. Its map starts as the ground players covered across every imported demo of that map, so more demos fill in more of it. A map with one floor above another, such as Nuke, is found from player heights rather than written into the code, and drawn as two floors side by side.",
        source: "README, The map in the round replay; ARCHITECTURE.md, D8. No bundled Valve artwork; the map is drawn from the demos",
      },
    ],
  },
  {
    slug: "sagas-of-blood-and-fire",
    title: "Sagas of Blood & Fire",
    altTitle: "IcelandHistoryMap",
    kind: "History map",
    tagline:
      "An interactive map of Iceland's historical battles and violent conflicts.",
    summary:
      "Iceland's conflicts are thoroughly documented and poorly presented: long prose, no geography, and no easy way to see that two events happened in the same valley two centuries apart.",
    built:
      "A map you move through rather than a page you scroll. Conflicts sit where they happened, a time dock runs underneath, and search, filters and seven guided story routes narrow it down. Open an event and it reads as a short story: what happened, who stood on each side, why it mattered, and how sure historians are.",
    interesting:
      "It is built for someone with five minutes, not a semester. That constraint, friendly and fast history for the impatient, decided the interface: the map answers ‘where and roughly when’ immediately, and everything else stays folded away. It is also honest about what is uncertain, which matters when half the sources are sagas.",
    insight:
      "Every event carries a confidence level, and saga-era places that are uncertain are marked as approximate instead of presented as fact.",
    stack: ["React", "TypeScript", "Vite", "Leaflet"],
    status: "Live",
    facts: [
      { label: "Events", value: "55, from 875 to 1976" },
      { label: "Story routes", value: "7 guided tours" },
      { label: "Languages", value: "English and Icelandic" },
    ],
    repo: "https://github.com/gunnthor/IcelandHistoryMap",
    live: "https://map.gunnthor.is",
    placement: "flagship",
    decisions: [
      {
        title: "Confidence is part of the data",
        body: "Each event is tagged high, medium or low confidence, and the map can be filtered by it. Confidence is drawn as solidity, never as fading: a marker's rim is solid, dashed or dotted. When a saga-era location is uncertain, the closest known modern place stands in and the location name says so.",
        source: "README, Correcting coordinates; Confidence levels. docs/DESIGN.md, Direction; Chrome",
      },
      {
        title: "One slot per event, not a scale",
        body: "The time dock gives every event an equal slot in chronological order instead of plotting years to scale. The crowded Sturlung decades get room to breathe, and 875 to 1976 still reads left to right.",
        source: "docs/DESIGN.md, Timeline",
      },
      {
        title: "One look that works on every map",
        body: "The 2026 redesign scored three visual directions. The dark ‘basalt and vellum’ one won because it was the only one that stayed legible over all four base maps, from satellite imagery to Ortelius's map of 1590. Long reading happens on paper-coloured panels.",
        source: "docs/DESIGN.md, Direction",
      },
      {
        title: "The data drives the interface",
        body: "The timeline range and the year sliders are derived from the events themselves, so adding an event never means editing a constant somewhere else.",
        source: "README, Correcting coordinates",
      },
      {
        title: "Every event has an address",
        body: "Each event has its own shareable URL, and older links in the previous format still resolve. Markers and the timeline are single tab stops: arrow keys move within them and Enter opens an event.",
        source: "README, Keyboard shortcuts",
      },
    ],
  },
  {
    slug: "fasteign",
    title: "Fasteign",
    altTitle: "Fasteignir",
    kind: "Property data",
    tagline:
      "Home sales and homes for sale in the Reykjavík capital region, with valuations, renovation histories read from the ads, and alerts for areas you draw.",
    summary:
      "Property prices are usually discussed through asking prices and anecdotes. HMS publishes every registered purchase agreement, which is a far better answer to ‘what do homes here actually sell for’, if you can get at it. And when you are house hunting, whether the roof, windows and pipes have been renewed is buried in each advertisement's text, if it is mentioned at all.",
    built:
      "An Icelandic-language site and the data platform under it. Anyone can use the sales map, market charts, area comparisons, the sales history of any property and a valuation for any address that shows its comparable sales. Signed-in users also get the homes for sale: advertisements valued beside their asking price, and the renovations and features their text mentions turned into filters, such as a roof replaced in the last ten years or a lift. Draw a circle or polygon on the map, save it with its filters as a watch, and get notified when a matching home is advertised. A 20-year maintenance planner splits planned work and its payments between the flats in a building. Underneath, a worker on its own server loads the official registers into PostgreSQL every day, reads new advertisements every three hours and keeps the valuation model trained.",
    interesting:
      "Every model had to earn its place. The first estimate was plain comparable sales, and each model since has been tested against it on sales it never saw. A ridge regression lost and stayed out. Boosted trees then won in all eight quarters of a rolling backtest, a random forest did better still, and adding each home's official assessment and floor brought the median error down to about 4.4%. The comparables still sit beside every estimate as its evidence.",
    insight:
      "Every model had to beat plain comparable sales on sales it never saw. A ridge regression lost; a random forest won.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "MapLibre"],
    status: "Live",
    facts: [
      { label: "Source", value: "HMS purchase agreements" },
      // README: "106,963 eligible Capital Region rows" in the current snapshot.
      { label: "Sales", value: "About 107,000 in the region" },
      // docs/VALUATION_MODEL.md, Fasteignamat and floor (D42): 4.43% MdAPE.
      { label: "Valuation", value: "4.4% median error" },
      { label: "Language", value: "Icelandic" },
    ],
    repo: "https://github.com/gunnthor/Fasteignir",
    live: "https://fasteign.gunnthor.is",
    placement: "flagship",
    decisions: [
      {
        title: "A model has to beat the baseline",
        body: "The live estimate started as comparable sales, with a median error of 5.8% across eight quarters, each valued only from sales registered before it began. A ridge regression lost to that baseline on a time-separated holdout and was never deployed. Boosted trees beat it in every quarter, for flats and houses alike, and a random forest did better still and replaced them.",
        source: "docs/VALUATION_MODEL.md, Evidence; Not used, and why; Gradient boosting investigation. README, Model experiment",
      },
      {
        title: "The evidence stays on screen",
        body: "The estimate is now 90% forest and 10% comparables, and reads each home's official assessment and floor: a 4.43% median error against 4.96% for the earlier half-and-half blend, better in every quarter. The valuation page still shows the comparables and the forest beside the combined figure, and a weekly job reruns the comparison.",
        source: "docs/VALUATION_MODEL.md, All three side by side (D38); Fasteignamat and floor (D42)",
      },
      {
        title: "Unknown is not unrenovated",
        body: "Renovations are read from an advertisement's own text with rules and dictionaries, no language model, so the same text always gives the same claims: which part, what was done, when, and how clearly the text says it. Painting never counts as a replacement and partial work never counts. A home whose advertisement says nothing is unknown, never ‘not renovated’, and a filter leaves it out unless you ask to include missing data.",
        source: "docs/RENOVATION_EXTRACTION.md, Claim fields; Approach. lib/renovation-filters.ts",
      },
      {
        title: "Small samples stay quiet",
        body: "No price is shown for fewer than five sales, and there is a warning under ten. Shared cards apply the same rule as the app.",
        source: "README, Available now",
      },
      {
        title: "Assumptions are written down",
        body: "The official field descriptions omit the monetary unit, so values are scaled by 1,000 based on the observed source scale. The assumption is stated, and it waits for confirmation from the data owner before a wider launch.",
        source: "README, Data and methodology",
      },
      {
        title: "A failed refresh changes nothing",
        body: "Every row keeps its source timestamp, hash, original fields and normalised audit reasons. The daily refresh ingests and builds into a folder that is not live and only then switches over, so a failed ingestion or build leaves the running site untouched.",
        source: "README, Data and methodology; Deploy and automatic refresh",
      },
    ],
  },
  {
    slug: "spinpage",
    title: "SpinPage",
    kind: "Toy",
    tagline:
      "A theatrical spinning wheel for draft orders, giveaways and any choice that deserves a show.",
    summary:
      "Random pickers are usually joyless form controls. The drama is the point: a decision feels fairer when you watch it land.",
    built:
      "Version 2.0 puts the whole game on one screen that never scrolls, from a 320 px phone to a 4K monitor: the wheel, a live scoreboard and a draft board that fills seat by seat. Around it sit hand-flick spinning, synthesised sound, a gremlin that fakes the stop, and a PANIC slice that throws the table into a horse race or a row of slot machines. A Chaos slider sets how often the twists turn up.",
    interesting:
      "The stunts never touch the odds. Every spin draws its winner before the wheel moves, and flicks, wind-backs and the gremlin only change the route it takes to get there. Flick it by hand and you set the speed, never the result. It is still plain HTML, CSS and JavaScript: no framework, no dependencies and no build step.",
    insight:
      "The winner is drawn before the wheel moves. The stunts only change the route it takes to get there.",
    stack: ["JavaScript", "Canvas", "Web Audio"],
    status: "Live",
    statusNote: "Version 2.0",
    facts: [
      { label: "Layout", value: "One screen, 320 px to 4K" },
      { label: "Dependencies", value: "None, and no build step" },
      { label: "Tests", value: "135 checks in 7 suites" },
    ],
    repo: "https://github.com/gunnthor/SpinPage",
    live: "https://www.ruglad.com",
    placement: "feature",
    decisions: [
      {
        title: "The draw comes first",
        body: "Every spin draws its winner, weighted by slice size, before the wheel moves a degree. Power-ups that do change the odds say so on screen, down to the percentage. The one exception, Rigged, has to be switched on by hand and switches itself off on reload.",
        source: "README, How To Use: Is it fair?",
      },
      {
        title: "Odds that lean away from repeats",
        body: "A twist that has just happened gets rarer for a while, and once a draft has taken more spins than it has names, the twists that undo picks ease off. Nothing is forced and nothing switches off. A balance test plays thousands of drafts: at Normal, twenty names now take about 30 spins, where they used to average 58 and could run past 300.",
        source: "README, Highlights: Chaos; Tests",
      },
      {
        title: "One screen, checked at fourteen sizes",
        body: "The wheel, the SPIN button and the live numbers are always on screen together, in four layouts from phone to desktop. A layout test fails if anything scrolls or falls off screen at any of 14 viewports from 320 × 568 to 1920 × 1080.",
        source: "README, One screen; Tests",
      },
      {
        title: "The same race at 60 Hz and 120 Hz",
        body: "The PANIC games run at a fixed 60 steps a second, so a 120 Hz phone plays the same race as a 60 Hz monitor. Skip ignores presses for its first second, so the key that spun the wheel cannot skip the game it started.",
        source: "README, Highlights: PANIC slice",
      },
      {
        title: "Classic scripts, on purpose",
        body: "The single file became a stylesheet and nine plain scripts rather than modules, so the page still opens straight from disk. Every change goes through one commit() that saves once and redraws everything from state, so no panel can show stale numbers.",
        source: "README, Project Structure",
      },
    ],
  },
  {
    slug: "nafnaval",
    title: "Nafnaval",
    kind: "Reference site",
    tagline:
      "Every name in the Icelandic name register, broken into the parts it is built from.",
    summary:
      "Icelandic names are compounds. Þórbjörg is Þór plus björg. That structure is the interesting part, and nothing online let you follow a single element from one name to the next.",
    built:
      "A static site covering the whole mannanafnaskrá: meaning, declension, categories, and how many people carry each name. Every element gets its own page, so you can start at a name and end up somewhere unexpected.",
    interesting:
      "Meaning resolves through a strict precedence chain: hand-written cited entries first, then a lexicon of roughly 215 Old Norse elements sourced to public-domain dictionaries, and only then AI-drafted text, which stays quarantined behind an óstaðfest badge and is never merged into the cited data. The model fills gaps; it does not get to launder itself into a source.",
    insight:
      "AI-drafted meanings are never merged into the cited data. They stay behind an óstaðfest (unconfirmed) badge.",
    stack: ["Astro", "TypeScript", "Static generation"],
    status: "Live",
    facts: [
      { label: "Pages", value: "About 6,000, prerendered" },
      { label: "Lexicon", value: "About 215 Old Norse elements" },
      { label: "Client JS", value: "One filtering island" },
    ],
    repo: "https://github.com/gunnthor/Nafnaval",
    live: "https://nafn.gunnthor.is",
    placement: "feature",
    decisions: [
      {
        title: "A strict order of trust",
        body: "Meaning comes from hand-written cited entries first, then a lexicon sourced to Zoëga (1910) and Cleasby-Vigfusson (1874), then AI drafts marked óstaðfest, and finally ‘not recorded’. Lower levels never overwrite higher ones.",
        source: "README, Hvernig merkingar verða til",
      },
      {
        title: "Tag the element, not the name",
        body: "A category added to an element such as þór applies to every name that contains it, so one decision reaches hundreds of pages.",
        source: "README, Hvernig merkingar verða til",
      },
      {
        title: "Builds never call the sources",
        body: "Bearer counts alone take about 11,000 requests to Þjóðskrá, so data is fetched deliberately and committed. Separate source tests check that upstream APIs still return the shapes the scripts expect, and treat a 429 as inconclusive rather than a failure.",
        source: "README, Skipanir; Heimildir og leyfi; Hýsing",
      },
    ],
  },
  {
    slug: "landlif",
    title: "Landlíf",
    altTitle: "Landsbyggðin lifi",
    kind: "Nonprofit website",
    tagline:
      "The website for an Icelandic nonprofit working to strengthen rural communities.",
    summary:
      "Landsbyggðin lifi is an association for the building up and strengthening of rural Iceland. It needed a public home the people running it could keep current themselves, rather than one that quietly goes stale the moment the developer moves on.",
    built:
      "An Icelandic-language site covering who they are and what they do, with news, photo galleries from events, and a way to get in touch. News and images are edited through a CMS, so the organisation publishes on its own schedule.",
    interesting:
      "It was built to be handed over. Content lives in Sanity so volunteers can post without touching code, and the repository now sits under the organisation's own GitHub account rather than mine. Success here looks like the site staying useful with no involvement from me at all.",
    insight:
      "Built to be handed over: volunteers publish through Sanity, and the code lives under the organisation's own GitHub account.",
    stack: ["Next.js", "TypeScript", "Sanity", "Vercel"],
    status: "Live",
    facts: [
      { label: "Built for", value: "A nonprofit association" },
      { label: "Language", value: "Icelandic" },
      { label: "Content", value: "Edited in Sanity" },
    ],
    repo: "https://github.com/LandsbyggdinLifi/landlif-website",
    live: "https://www.landlif.is",
    placement: "brief",
    syncGithub: false,
  },
  {
    slug: "iceland-live",
    title: "Iceland Live",
    kind: "Live map",
    tagline:
      "A real-time map of earthquakes, volcanic systems and official warnings around Iceland.",
    summary:
      "Veðurstofan publishes everything needed to follow what the ground is doing, but spread across feeds and pages. A raw count also says very little: twenty earthquakes is an ordinary day in one place and a warning sign in another.",
    built:
      "The homepage is the application: a dark map of every recorded earthquake in the chosen window, with official warnings, volcanic systems, Reykjanes lava fields, radar interferograms, air quality, road cameras and IMO's dispersal simulations layered on top.",
    interesting:
      "It compares each region only with its own past, so activity is ranked by how unusual it is for that place rather than by raw volume. The written summary is generated deterministically from the data with no language model, and anything that is a model rather than a measurement says so before it shows a number.",
    insight:
      "Each region is compared only with its own past, so activity is ranked by how unusual it is there, not by raw count.",
    stack: ["Next.js", "TypeScript", "MapLibre", "Tailwind CSS"],
    status: "Live",
    facts: [
      { label: "Source", value: "Veðurstofa Íslands" },
      { label: "Windows", value: "1 hour to 30 days" },
      { label: "Summary", value: "Deterministic, no LLM" },
    ],
    repo: "https://github.com/gunnthor/iceland-live",
    live: "https://live.gunnthor.is",
    placement: "brief",
    decisions: [
      {
        title: "CSV over GeoJSON, on purpose",
        body: "IMO's CSV carries two fields the GeoJSON leaves out: the review status of each event and the magnitude scale. Both are worth showing, so the map reads the CSV, and columns are matched by name rather than position.",
        source: "README, Data sources: Earthquakes",
      },
      {
        title: "A fixed depth is not a precise one",
        body: "Some depths are assigned by an operator and arrive with an uncertainty of exactly zero. They are shown as ‘10.0 km (fixed)’ with an explanation, instead of looking like the most precise readings on the map.",
        source: "README, Per-event uncertainties, and the units problem",
      },
      {
        title: "No clustering",
        body: "A 30-day window is about 2,800 points. One WebGL layer draws them without effort, and clustering would hide the very thing the map is for: the shape of a swarm. The app has four runtime dependencies in total.",
        source: "README, Stack",
      },
      {
        title: "A simulation is not a forecast",
        body: "IMO runs dispersal models for selected volcanoes several times a day, whether or not anything is happening. The panel says so before it lists anything, and every row shows the plume height as an assumption the model was given.",
        source: "README, Scientific integrity",
      },
      {
        title: "Arithmetic, not interpretation",
        body: "Regional observations state the numbers they came from and can show their own method. A test fails if any generated sentence contains predictive or hazard language such as ‘imminent’ or ‘evacuate’.",
        source: "README, Scientific integrity",
      },
    ],
  },
  {
    slug: "vindur",
    title: "Vindur",
    altTitle: "wind-reykjavik",
    kind: "Weather map",
    tagline:
      "Live wind over the Reykjavík capital region, drawn as particles and scored against real observations.",
    summary:
      "A 2 km forecast field animated as particles, with Veðurstofan weather stations laid on top. The animation is not the point. Seeing at a glance where the forecast and the actual measurements disagree is the point.",
    built:
      "A keyless map with no npm dependencies. The model grid comes from Open-Meteo's DMI Harmonie run, the station readings come straight from Veðurstofan, and a scrubber runs from 24 hours back to 48 hours ahead.",
    interesting:
      "It grades itself. An accuracy tab compares every station against the model interpolated to that station's exact coordinates, reporting bias, MAE and RMSE, including the rounds where the model is wrong. And a rule worth stating: scrub away from now and the station markers switch to model values and say so, because a stale reading should never be dressed up as a forecast.",
    insight:
      "It grades itself: every station is checked against the model at its exact coordinates, with bias, MAE and RMSE on show.",
    stack: ["JavaScript", "Leaflet", "Canvas", "Node"],
    status: "Live",
    facts: [
      { label: "Model", value: "DMI Harmonie, about 2 km" },
      { label: "Observations", value: "19 Veðurstofan stations" },
      { label: "Window", value: "24 h back, 48 h ahead" },
    ],
    repo: "https://github.com/gunnthor/wind-reykjavik",
    live: "https://wind-reykjavik.vercel.app",
    placement: "brief",
    decisions: [
      {
        title: "A stale reading is not a forecast",
        body: "Observations only exist for the present. Scrub away from now and the station points switch to model values, and the interface says so.",
        source: "README, What's on screen",
      },
      {
        title: "Pressure was built, then removed",
        body: "Across a 60 km box, mean sea-level pressure varies by under 1 hPa, so the layer was a flat grey wash. It moved to the meteogram, where the trend is the whole point of a barometer.",
        source: "README, What's on screen",
      },
      {
        title: "Isotherms instead of a colour flood",
        body: "A fixed diverging temperature scale flooded the map, so temperature is carried by isotherms every 2 °C, with the freezing line picked out brighter.",
        source: "README, What's on screen",
      },
      {
        title: "A server for one missing header",
        body: "Veðurstofan's station feed sends no CORS header, so the browser cannot read it directly. A small Node server relays it and keeps the accuracy log.",
        source: "README, Observations: Veðurstofa Íslands",
      },
    ],
  },
  {
    slug: "memeguessr",
    title: "MemeGuessr",
    kind: "Game",
    tagline: "A daily game about guessing when memes went viral.",
    summary:
      "Everyone recognises the meme. Almost nobody can place the year. That gap between instant recognition and total vagueness is the whole game.",
    built:
      "Five rounds a game from a deck of 126 memes: see the meme, drag a timeline to the month you think it broke, and score by how close you were. A daily mode gives everyone the same memes, and results share as a spoiler-free grid with their own preview card. Two prototype spin-offs now sit beside it: Guess the Reaction, which hides a reaction meme behind a situation and five guesses, and Cursed Casting, which staffs a wedding with meme characters.",
    interesting:
      "It moves the guessing axis from space to time. Virality is a slope rather than a date, so scoring has to reward being roughly right: points fall off with a half-life of about 18 months instead of dropping to zero for a near miss.",
    insight:
      "Virality is a slope, not a date, so points fall off gradually instead of punishing a near miss.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    status: "Live",
    facts: [
      { label: "Format", value: "5 rounds, daily or random" },
      { label: "Deck", value: "126 memes, 2005 to 2026" },
      { label: "Scoring", value: "Up to 5,000 per round" },
    ],
    repo: "https://github.com/gunnthor/memeguessr",
    live: "https://www.memeguessr.com",
    placement: null,
  },
  {
    slug: "file-change-notifier",
    title: "File Change Notifier",
    altTitle: "FileChangeNotify",
    kind: "Desktop utility",
    tagline:
      "Phone notifications when files change or new rows arrive in SQL Server.",
    summary:
      "Waiting for a download, an export or new database records should not mean staying at the desk and checking the same window. A notification makes it possible to step away.",
    built:
      "A Python desktop app for Windows with two monitoring modes: folder changes and new SQL Server rows. It sends alerts through ntfy, keeps running in the system tray, and lets you filter incoming rows or include a column's value in the message.",
    interesting:
      "The SQL monitor starts by recording a baseline, so existing rows do not trigger an alert. It detects the table's identity column, or a suitable integer key such as Dynamics AX/D365's RecId, to track new arrivals. Filters narrow which inserts count; updates to older rows do not trigger another notification.",
    insight:
      "The SQL monitor records a baseline first, so existing rows do not trigger an alert.",
    stack: ["Python", "SQL Server", "watchdog", "ntfy"],
    status: "Live",
    statusNote: "Windows desktop app",
    facts: [
      { label: "Monitors", value: "Folders and SQL Server" },
      { label: "Alerts", value: "Phone push via ntfy" },
      { label: "Runs", value: "In the Windows system tray" },
    ],
    repo: "https://github.com/gunnthor/FileChangeNotify",
    placement: "brief",
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function projectNumber(project: Project): string {
  return String(projects.indexOf(project) + 1).padStart(2, "0");
}

export function hasCasePage(project: Project): boolean {
  return Boolean(project.decisions?.length);
}

export const caseProjects = projects.filter(hasCasePage);

/** Slugs that have a case page, for links that must not 404. */
export type CaseSlug = "sagas-of-blood-and-fire" | "iceland-live" | "vindur" | "nafnaval" | "spinpage" | "fasteign" | "cs2-performance-analyzer";

export function byPlacement(placement: Exclude<Placement, null>): Project[] {
  return projects.filter((project) => project.placement === placement);
}
