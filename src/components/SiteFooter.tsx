import { EMAIL, site } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <p className="colophon">
          © {new Date().getUTCFullYear()}{" "}{site.name}
          <span className="footer-note">No tracking. Just things I made.</span>
        </p>
        <ul className="footer-links">
          <li><a href="#main">Back to top</a></li>
          <li>
            <a href={site.links.github} target="_blank" rel="noopener noreferrer">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={site.links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          {EMAIL ? <li><a href={`mailto:${EMAIL}`}>Email</a></li> : null}
        </ul>
      </div>
      <p className="wrap footer-credit">Iceland coastline: Natural Earth, public domain. Project screenshots are dated at capture.</p>
    </footer>
  );
}
