import { Link } from 'react-router-dom';
import { totalsOf } from '../hooks/useRegisterData.js';
import { formatNumber } from '../utils/format.js';
import { CHART_ICONS } from './icons.jsx';

/**
 * The sub-pages, shown as cards in the hero.
 * `to` is a route in App.jsx; `strip` is the colour of the card's top edge (a theme colour from global.css);
 * `description` gets the register's totals, so its numbers stay current.
 */
const PAGE_LINKS = [
  {
    to: '/find',
    title: 'Find a name',
    strip: 'var(--accent)',
    description: (totals) => `Search all ${formatNumber(totals.names)} names, with every page they were printed on`,
  },
  {
    to: '/after-print',
    title: 'After print',
    strip: 'var(--red)',
    description: (totals) => `${formatNumber(totals.events)} strike-offs, transfers, corrections and additions`,
  },
  {
    to: '/archive',
    title: 'The archive',
    strip: 'var(--purple)',
    description: (totals) => `All ${formatNumber(totals.decisions)} decisions, with their scanned pages`,
  },
];

export function Hero({ register }) {
  const totals = totalsOf(register);

  return (
    <header className="hero">
      <div className="strip" />
      {/* Two columns: the title on the left, the page cards stacked on the right (one column on phones). */}
      <div className="wrap">
        <div className="hero-text">
          <h1>The register of court experts, bankruptcy trustees and settlement supervisors</h1>
        </div>
        <nav className="pagelinks" aria-label="Pages">
          {PAGE_LINKS.map((link) => (
            <Link key={link.to} className="pagelink" to={link.to} style={{ '--s': link.strip }}>
              <b>{link.title}</b>
              <span>{link.description(totals)}</span>
              <span className="open">Open page</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

/**
 * Shortcuts to the three charts on the main page, shown under the hero.
 * `href` is the chart section's id; clicking scrolls down to it.
 */
const CHART_LINKS = [
  { href: '#crowd', title: 'Names', icon: CHART_ICONS.names },
  { href: '#years', title: 'Timeline', icon: CHART_ICONS.timeline },
  { href: '#branches', title: 'Branches', icon: CHART_ICONS.branches },
];

export function ChartLinks() {
  return (
    <nav className="wrap chartlinks" aria-label="Charts on this page">
      {CHART_LINKS.map((link) => (
        <a key={link.href} className="chartlink" href={link.href}>
          <span className="chartlink-title">{link.title}</span>
          <span className="chartlink-icon" aria-hidden="true">
            {link.icon}
          </span>
        </a>
      ))}
    </nav>
  );
}

/**
 * The top of a sub-page: the navy strip, then a "Back" button and a breadcrumb trail
 * that starts at the main page. `title` is the current page's name, as in PAGE_LINKS.
 */
export function SubpageHeader({ title }) {
  return (
    <>
      <div className="strip" />
      <nav className="wrap crumbs" aria-label="Breadcrumb">
        <Link className="crumbs-back" to="/">
          <span aria-hidden="true">←</span> Back
        </Link>
        <ol>
          <li>
            <Link to="/">The register of court experts, bankruptcy trustees and settlement supervisors</Link>
          </li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
    </>
  );
}
