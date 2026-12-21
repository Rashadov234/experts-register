import { Link } from 'react-router-dom';
import { totalsOf } from '../hooks/useRegisterData.js';
import { formatNumber } from '../utils/format.js';

/**
 * The sub-pages, shown as cards in the hero (styled like the key figures below them).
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
          <div className="eyebrow">Gherbal Initiative · Open data, retold</div>
          <h1>
            <b>{formatNumber(totals.names)}</b> people a Lebanese court can appoint, and the Gazette page behind each one
          </h1>
          <p className="lede">
            Decree-law 65 of 1983 lets courts appoint experts, bankruptcy trustees and preventive-settlement supervisors
            only from tables printed in the Official Gazette. These are those tables: every name read from{' '}
            {formatNumber(totals.decisions)} decisions between {totals.firstYear} and {totals.lastYear}, with the
            scanned page it was printed on.
          </p>
          <nav className="pagelinks" aria-label="Pages">
            {PAGE_LINKS.map((link) => (
              <Link key={link.to} className="pagelink" to={link.to} style={{ '--s': link.strip }}>
                <b>
                  {link.title}
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </b>
                <span>{link.description(totals)}</span>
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
        <span className="eyebrow">Gherbal Initiative · Open data, retold</span>
      </div>
    </header>
  );
}

export function KeyFigures({ register }) {
  const totals = totalsOf(register);
  const figures = [
    {
      strip: '#0c9fc1',
      value: formatNumber(totals.names),
      label: "distinct names, as matched by Gherbal's own search",
    },
    { strip: '#57b384', value: formatNumber(totals.rows), label: 'rows read: many names were printed more than once' },
    { strip: '#9a89cf', value: formatNumber(totals.decisions), label: 'Gazette decisions touching the register' },
    { strip: '#f59e0b', value: formatNumber(totals.scans), label: 'scanned Gazette pages in this page, ready to open' },
    { strip: '#df8080', value: formatNumber(totals.branches), label: 'branches of expertise on the printed tables' },
    { strip: '#4a6fb5', value: `${totals.firstYear}–${totals.lastYear}`, label: 'years of publication covered' },
  ];

  return (
    <div className="wrap">
      <div className="figs">
        {figures.map((figure) => (
          <div key={figure.label} className="fig" style={{ '--s': figure.strip }}>
            <b>{figure.value}</b>
            <span>{figure.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
