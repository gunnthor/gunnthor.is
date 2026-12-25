import Link from "next/link";
import { ViewTransition } from "react";
import { HeroMap } from "@/components/HeroMap";
import { ProjectActions, ProjectShot, Status } from "@/components/ProjectParts";
import { hasCasePage, projects, type Project } from "@/content/projects";
import { EMAIL, site } from "@/content/site";

const selected = projects.filter((project) => project.placement === "flagship" || project.placement === "feature");
const more = projects.filter((project) => project.placement === "brief");

const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number) => NUMBER_WORDS[n] ?? String(n);
const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

const personSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  description: site.metaDescription,
  sameAs: [site.links.github, site.links.linkedin],
};

function ProjectCard({ project, featured = false }: { project: Project; featured?: boolean }) {
  return (
    <article className={`project-card${featured ? " project-card--featured" : ""}`} aria-labelledby={`p-${project.slug}`}>
      <ProjectShot project={project} linked sizes={featured ? "(min-width: 1100px) 660px, (min-width: 760px) 60vw, 100vw" : "(min-width: 1100px) 520px, (min-width: 760px) 46vw, 100vw"} />
      <div className="project-card-copy">
        <div className="project-card-meta">
          <span className="meta">{project.kind}</span>
          <Status project={project} />
        </div>
        <h3 id={`p-${project.slug}`}>
          {hasCasePage(project) ? <Link href={`/projects/${project.slug}`}>{project.title}</Link> : project.title}
        </h3>
        <p>{project.tagline}</p>
        {featured ? <p className="project-card-insight">{project.insight}</p> : null}
        <p className="project-stack">{project.stack.join(" · ")}</p>
        <ProjectActions project={project} />
      </div>
    </article>
  );
}

export default function HomePage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />

        <section className="hero wrap" aria-labelledby="hero-heading">
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="hero-name meta">{site.name}</p>
              <h1 id="hero-heading">{site.headline}<br /><span className="hero-tail">{site.headlineTail}</span></h1>
              <p className="hero-lede">{site.lede}</p>
              <div className="actions">
                <a href="#work" className="btn">Explore projects</a>
                <a href={site.links.github} className="action" target="_blank" rel="noopener noreferrer">
                  View GitHub<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
            <div className="hero-location">
              <HeroMap />
            </div>
          </div>
          <div className="hero-footnote meta">
            <span>Data migration by day. Building after hours.</span>
            <span>Maps, tools & a few experiments</span>
          </div>
        </section>

        <section id="work" className="work-section wrap" aria-labelledby="work-heading">
          <div className="section-heading">
            <div>
              <p className="label">Selected work</p>
              <h2 id="work-heading">The {count(selected.length)} I would show first.</h2>
            </div>
            <p>Things I wanted to exist.{" "}<br />So I started building them.</p>
          </div>
          <div className="project-grid">
            {selected.map((project, index) => <ProjectCard key={project.slug} project={project} featured={index === 0} />)}
          </div>
        </section>

        <section className="workbench wrap" aria-labelledby="workbench-heading">
          <div className="section-heading section-heading--small">
            <div>
              <p className="label">Also on the workbench</p>
              <h2 id="workbench-heading">{capitalise(count(more.length))} more worth a look.</h2>
            </div>
            <Link href="/projects" className="action">Full project index</Link>
          </div>
          <div className="workbench-list">
            {more.map((project) => (
              <article key={project.slug} className="workbench-row" aria-labelledby={`p-${project.slug}`}>
                <div>
                  <h3 id={`p-${project.slug}`}>
                    {hasCasePage(project) ? <Link href={`/projects/${project.slug}`}>{project.title}</Link> : <Link href={`/projects#${project.slug}`}>{project.title}</Link>}
                  </h3>
                  <p>{project.tagline}</p>
                </div>
                <span className="meta workbench-kind">{project.kind}</span>
                <Link href={hasCasePage(project) ? `/projects/${project.slug}` : `/projects#${project.slug}`} className="action">
                  Explore<span className="sr-only"> {project.title}</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="about" className="about-section" aria-labelledby="about-heading">
          <div className="wrap about-grid">
            <div>
              <p className="label">A little about me</p>
              <h2 id="about-heading">A data person.<br /><span>A building habit.</span></h2>
              <p className="about-location meta">Based in {site.location} · UTC+0</p>
            </div>
            <div className="about-copy">
              {site.about.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
              <p className="about-note">Small scope. Real data. Something you can actually use.</p>
            </div>
          </div>
        </section>

        <section id="contact" className="contact wrap" aria-labelledby="contact-heading">
          <div>
            <p className="label">Say hello</p>
            <h2 id="contact-heading">Found something<br /><span>worth talking about?</span></h2>
            <p>
              Data, AI, a project on this page, or one you think I should build.
              {EMAIL ? null : " For now, LinkedIn is the best way to reach me."}
            </p>
          </div>
          <div className="contact-links">
            {EMAIL ? <a href={`mailto:${EMAIL}`} className="btn">Email me</a> : null}
            <a href={site.links.linkedin} className="btn" target="_blank" rel="noopener noreferrer">
              Find me on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a href={site.links.github} className="action" target="_blank" rel="noopener noreferrer">
              Or explore the code on GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </section>
      </div>
    </ViewTransition>
  );
}
