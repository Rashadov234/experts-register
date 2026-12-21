import { Link } from 'react-router-dom';
import { totalsOf } from '../hooks/useRegisterData.js';
import { formatNumber } from '../utils/format.js';

/**
 * The sub-pages, shown as cards in the hero.
 * `to` is a route in App.jsx; `strip` is the colour of the card's top edge;
 * `description` gets the register's totals, so its numbers stay current.
 */
const PAGE_LINKS = [
  {
    to: '/find',
    title: 'Find a name',
    strip: '#0c9fc1',
    description: (totals) => `Search all ${formatNumber(totals.names)} names, with every page they were printed on`,
  },
  {
    to: '/after-print',
    title: 'After print',
    strip: '#df8080',
    description: (totals) => `${formatNumber(totals.events)} strike-offs, transfers, corrections and additions`,
  },
  {
    to: '/archive',
    title: 'The archive',
    strip: '#9a89cf',
    description: (totals) => `All ${formatNumber(totals.decisions)} decisions, with their scanned pages`,
  },
];

export function Hero({ register }) {
  const totals = totalsOf(register);

  return (
    <header className="hero" id="top">
      <div className="strip" />
      <div className="wrap">
        <div>
          <h1>The register of court experts, bankruptcy trustees and settlement supervisors</h1>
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
      </div>
    </header>
  );
}

/** The top of a sub-page: the navy strip and a link back to the main page. */
export function SubpageHeader() {
  return (
    <header className="subhead">
      <div className="strip" />
      <div className="wrap">
        <Link className="pill press" to="/">
          ← Back to the register
        </Link>
        <span className="eyebrow">Gherbal Initiative · Open data</span>
      </div>
    </header>
  );
}
