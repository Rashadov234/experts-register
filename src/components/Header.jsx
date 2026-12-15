import { useActiveSection } from '../hooks/usePageEffects.js';
import { formatNumber } from '../utils/format.js';

const NAV_LINKS = [
  { id: 'crowd', label: 'The crowd' },
  { id: 'years', label: 'The years' },
  { id: 'branches', label: 'Branches' },
  { id: 'moves', label: 'After print' },
  { id: 'find', label: 'Find a name' },
  { id: 'archive', label: 'The archive' },
  { id: 'method', label: 'Method' },
];
const NAV_IDS = NAV_LINKS.map((link) => link.id);

/** Values shown before data.json has loaded; they are replaced by the live counts. */
const DEFAULT_TOTALS = {
  names: 15740,
  rows: 26542,
  decisions: 372,
  scans: 910,
  branches: 275,
  firstYear: 1945,
  lastYear: 2026,
};

export function NavBar() {
  const activeId = useActiveSection(NAV_IDS);
  return (
    <>
      <div className="strip" />
      <nav className="nav" aria-label="Sections">
        <div className="wrap">
          <a className="brand" href="#top">
            Gherbal · Experts
          </a>
          {NAV_LINKS.map((link) => (
            <a key={link.id} href={`#${link.id}`} className={activeId === link.id ? 'on' : undefined}>
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    </>
  );
}

export function Hero({ register }) {
  const totals = register ? register.totals : DEFAULT_TOTALS;

  return (
    <header className="hero" id="top">
      <div className="wrap">
        <div>
          <div className="eyebrow">Gherbal Initiative · Open data, retold</div>
          <h1>
            <b>{formatNumber(totals.names)}</b> people a Lebanese court can appoint, and the Gazette page behind each one
          </h1>
          <p className="lede">
            Decree-law 65 of 1983 lets courts appoint experts, bankruptcy trustees and preventive-settlement supervisors
            only from tables printed in the Official Gazette. These are those tables: every name read from{' '}
            {formatNumber(totals.decisions)} decisions between {totals.firstYear} and {totals.lastYear}, with the scanned page it was printed on.
          </p>
          <div className="cta">
            <a
              className="pill on press"
              href="#crowd"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              Explore the crowd
            </a>
            <a
              className="pill press"
              href="#find"
              style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            >
              Find a name
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

export function KeyFigures({ register }) {
  const totals = register ? register.totals : DEFAULT_TOTALS;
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
