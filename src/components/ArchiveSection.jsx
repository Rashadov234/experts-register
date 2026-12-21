import { useEffect, useMemo, useState } from 'react';
import { useDialogs } from '../context/DialogContext.jsx';
import { totalsOf } from '../hooks/useRegisterData.js';
import { useI18n } from '../i18n/i18n.js';
import { normalizeArabic } from '../utils/format.js';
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
  const { t, formatDate, formatNumber, decisionTypeName } = useI18n();
  const [typeFilter, setTypeFilter] = useState(ALL);
  const [typedQuery, setTypedQuery] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(typedQuery), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typedQuery]);

  const decisions = useMemo(() => register?.decisions ?? [], [register]);

  // Decision types, most common first: [[type, count], ...]
  const typeCounts = useMemo(() => {
    const counts = {};
    decisions.forEach((d) => (counts[d.type] = (counts[d.type] || 0) + 1));
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [decisions]);
  const namedTypes = useMemo(() => typeCounts.slice(0, NAMED_TYPE_FILTERS).map(([type]) => type), [typeCounts]);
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
    { value: ALL, label: t('archive.all', { count: decisions.length }) },
    ...typeCounts
      .slice(0, NAMED_TYPE_FILTERS)
      .map(([type, n]) => ({ value: type, label: `${decisionTypeName(type)} ${n}` })),
    { value: OTHER, label: t('archive.other', { count: otherCount }) },
  ];

  return (
    <Section
      id="archive"
      title={t('archive.title', { count: totalsOf(register).decisions })}
      lede={t('archive.lede')}
    >
      <div className="card archive">
        <div className="actl">
          <input
            type="search"
            dir="auto"
            placeholder={t('archive.searchPlaceholder')}
            aria-label={t('archive.searchLabel')}
            value={typedQuery}
            onChange={(e) => {
              setTypedQuery(e.target.value);
              setPage(1);
            }}
          />
          <div className="pills">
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

        <div className="hscroll">
          <table className="atable stack">
            <thead>
              <tr>
                <th>{t('archive.columns.published')}</th>
                <th>{t('archive.columns.issuePage')}</th>
                <th>{t('archive.columns.decision')}</th>
                <th>{t('archive.columns.title')}</th>
                <th>{t('archive.columns.namesRead')}</th>
                <th>{t('archive.columns.pages')}</th>
              </tr>
            </thead>
            <tbody>
              {register && visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="note">
                    {t('archive.noMatch')}
                  </td>
                </tr>
              )}
              {visible.map((d) => (
                <tr key={d.id}>
                  <td className="num" data-l={t('archive.columns.published')}>
                    {formatDate(d.publishedOn)}
                  </td>
                  <td className="num" data-l={t('archive.columns.issuePage')}>
                    {d.issue}
                    {d.isSupplement ? '*' : ''} · {d.page ?? '—'}
                  </td>
                  <td data-l={t('archive.columns.decision')}>
                    {decisionTypeName(d.type)}
                    {d.number && (
                      <>
                        {' '}
                        <span className="num">{d.number}</span>
                      </>
                    )}
                  </td>
                  <td className="ttl ar" data-l={t('archive.columns.titleShort')}>
                    {d.title}
                  </td>
                  <td className="num" data-l={t('archive.columns.namesRead')}>
                    {d.namesRead ? formatNumber(d.namesRead) : '—'}
                  </td>
                  <td data-l={t('archive.columns.pages')}>
                    {d.scannedPages.length ? (
                      <button className="scanbtn" onClick={() => openDecision(d.id)}>
                        {t('archive.pageButton', { count: d.scannedPages.length })}
                      </button>
                    ) : (
                      <a
                        className="scanbtn"
                        href={decisionSourceUrl(d)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('common.issueLink')}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pager page={currentPage} pageCount={pageCount} onChange={changePage}>
          <span className="note">{t('archive.decisionCount', { count: matches.length })}</span>
        </Pager>
      </div>
    </Section>
  );
}
