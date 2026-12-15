import { useEffect, useMemo, useState } from 'react';
import { DECISION_TYPE_NAMES } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { formatDate, formatNumber, normalizeArabic } from '../utils/format.js';
import { decisionSourceUrl } from '../utils/gazette.js';
import { Pager, Section } from './Shared.jsx';

const ROWS_PER_PAGE = 20;
const SEARCH_DEBOUNCE_MS = 150;
const NAMED_TYPE_FILTERS = 4; // the four most common types get their own pill; the rest go under "Other"
const ALL = '';
const OTHER = '*other';

/** Every decision, newest first, with type pills, a search box and links to its scanned pages. */
export function ArchiveSection({ register }) {
  const { openDecision } = useDialogs();
  const [typeFilter, setTypeFilter] = useState(ALL);
  const [typedQuery, setTypedQuery] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(typedQuery), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typedQuery]);

  const decisions = register?.decisions ?? [];

  const typeCounts = useMemo(() => {
    const counts = {};
    decisions.forEach((d) => (counts[d.type] = (counts[d.type] || 0) + 1));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [decisions]);
  const namedTypes = typeCounts.slice(0, NAMED_TYPE_FILTERS).map(([type]) => type);
  const otherCount = typeCounts.slice(NAMED_TYPE_FILTERS).reduce((sum, [, n]) => sum + n, 0);

  const matches = useMemo(() => {
    const key = normalizeArabic(query);
    const exact = query.trim(); // decision number, issue number or year
    return decisions.filter((d) => {
      const typeMatches =
        typeFilter === ALL || (typeFilter === OTHER ? !namedTypes.includes(d.type) : d.type === typeFilter);
      const textMatches =
        !key ||
        normalizeArabic(d.title).includes(key) ||
        String(d.number) === exact ||
        String(d.issue) === exact ||
        String(d.year) === exact;
      return typeMatches && textMatches;
    });
  }, [decisions, typeFilter, query, namedTypes]);

  const pageCount = Math.max(1, Math.ceil(matches.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visible = matches.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

  function selectType(type) {
    setTypeFilter(type);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    document.getElementById('archive').scrollIntoView();
  }

  const typePills = [
    { value: ALL, label: `All ${decisions.length}` },
    ...typeCounts
      .slice(0, NAMED_TYPE_FILTERS)
      .map(([type, n]) => ({ value: type, label: `${DECISION_TYPE_NAMES[type] || type} ${n}` })),
    { value: OTHER, label: `Other ${otherCount}` },
  ];

  return (
    <Section
      id="archive"
      title={`The archive: all ${formatNumber(register?.totals.decisions ?? 372)} decisions`}
      lede='Everything the Gazette published about the register, newest first. "Names read" counts the rows Gherbal has read from that decision; a dash means none were read from it, usually because it amends names rather than listing them. Most decisions open straight onto their scanned pages.'
    >
      <div className="card archive">
        <div className="actl">
          <input
            id="aq"
            type="search"
            dir="auto"
            placeholder="Search titles, decision or issue number"
            aria-label="Search decisions"
            value={typedQuery}
            onChange={(e) => {
              setTypedQuery(e.target.value);
              setPage(1);
            }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {register &&
              typePills.map((pill) => (
                <button
                  key={pill.value}
                  className={`pill press${typeFilter === pill.value ? ' on' : ''}`}
                  onClick={() => selectType(pill.value)}
                >
                  {pill.label}
                </button>
              ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="atable stack">
            <thead>
              <tr>
                <th>Published</th>
                <th>Issue · page</th>
                <th>Decision</th>
                <th>Title, as printed</th>
                <th>Names read</th>
                <th>Pages</th>
              </tr>
            </thead>
            <tbody>
              {register && visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="note">
                    No decision matches.
                  </td>
                </tr>
              )}
              {visible.map((d) => (
                <tr key={d.id}>
                  <td className="num" data-l="Published">
                    {formatDate(d.publishedOn)}
                  </td>
                  <td className="num" data-l="Issue · page">
                    {d.issue}
                    {d.isSupplement ? '*' : ''} · {d.page ?? '—'}
                  </td>
                  <td data-l="Decision">
                    {DECISION_TYPE_NAMES[d.type] || d.type}
                    {d.number && (
                      <>
                        {' '}
                        <span className="num">{d.number}</span>
                      </>
                    )}
                  </td>
                  <td className="ttl ar" data-l="Title">
                    {d.title}
                  </td>
                  <td className="num" data-l="Names read">
                    {d.namesRead ? formatNumber(d.namesRead) : '—'}
                  </td>
                  <td data-l="Pages">
                    {d.scannedPages.length ? (
                      <button className="scanbtn" onClick={() => openDecision(d.id)}>
                        {d.scannedPages.length} page{d.scannedPages.length > 1 ? 's' : ''}
                      </button>
                    ) : (
                      <a
                        className="scanbtn"
                        style={{ display: 'inline-block', textDecoration: 'none' }}
                        href={decisionSourceUrl(d)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Issue ↗
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pager page={currentPage} pageCount={pageCount} onChange={changePage}>
          <span className="note">{formatNumber(matches.length)} decisions</span>
        </Pager>
      </div>
    </Section>
  );
}
