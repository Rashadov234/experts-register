import { useEffect, useMemo, useState } from 'react';
import { GOVERNORATE_ORDER, STATUS_STRUCK_OFF, STATUS_TRANSFERRED } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { totalsOf } from '../hooks/useRegisterData.js';
import { useI18n } from '../i18n/i18n.js';
import { governorateColor, normalizeArabic } from '../utils/format.js';
import { Pager, Section } from './Shared.jsx';

const RESULTS_PER_PAGE = 24;
const SEARCH_DEBOUNCE_MS = 140;

const EMPTY_FILTERS = { query: '', governorate: '', branch: '', custom: null };

/** How the results are shown: as cards or as a table (texts: finder.views.*). The choice is remembered in the browser. */
const VIEWS = ['cards', 'table'];
const VIEW_STORAGE_KEY = 'finder-view';

function useResultsView() {
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_STORAGE_KEY) === 'table' ? 'table' : 'cards';
    } catch {
      return 'cards'; // storage can be blocked (private mode, strict settings)
    }
  });
  function chooseView(next) {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // not remembered, but the view still changes
    }
  }
  return [view, chooseView];
}

/**
 * Search across every name.
 * `preset` comes from a click on the dot field (home page): { filter, version }. A new version replaces the filters.
 */
export function FinderSection({ register, loadState, preset }) {
  const { openPerson } = useDialogs();
  const i18n = useI18n();
  const { t, governorateName, branchName, isBranchTranslated } = i18n;
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [typedQuery, setTypedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [view, setView] = useResultsView();

  // Apply a filter sent from the dot field.
  useEffect(() => {
    if (!preset) return;
    const { filter } = preset;
    setTypedQuery('');
    setFilters({
      query: '',
      governorate: filter.governorateIndex != null ? String(filter.governorateIndex) : '',
      branch: filter.branchIndex != null ? String(filter.branchIndex) : '',
      custom: filter.custom || null,
    });
    setPage(1);
  }, [preset]);

  // Debounce typing so filtering every name doesn't run on each keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.query === typedQuery ? f : { ...f, query: typedQuery }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typedQuery]);

  const branchOptions = useMemo(() => {
    if (!register) return [];
    const counts = {};
    register.people.forEach((p) => (counts[p.branchIndex] = (counts[p.branchIndex] || 0) + 1));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([branchIndex, count]) => {
        const arabic = register.branches[branchIndex];
        const name = isBranchTranslated(arabic) ? `${branchName(arabic)} · ${arabic}` : branchName(arabic);
        return { value: branchIndex, label: `${name} (${count})` };
      });
  }, [register, branchName, isBranchTranslated]);

  const matches = useMemo(() => {
    if (!register) return [];
    const key = normalizeArabic(filters.query);
    return register.people.filter(
      (p) =>
        (!key || p.searchKey.includes(key)) &&
        (filters.governorate === '' || String(p.governorateIndex) === filters.governorate) &&
        (filters.branch === '' || String(p.branchIndex) === filters.branch) &&
        (!filters.custom || filters.custom.test(p)),
    );
  }, [register, filters]);

  const pageCount = Math.max(1, Math.ceil(matches.length / RESULTS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visible = matches.slice((currentPage - 1) * RESULTS_PER_PAGE, currentPage * RESULTS_PER_PAGE);

  function updateFilter(name, value) {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  }

  function handleQueryChange(value) {
    setTypedQuery(value);
    setFilters((f) => ({ ...f, custom: null })); // typing clears a filter that came from the dot field
    setPage(1);
  }

  function clearAll() {
    setTypedQuery('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    document.getElementById('find').scrollIntoView();
  }

  let countText;
  if (loadState.status === 'error') countText = t('finder.loadError');
  else if (!register) countText = t('finder.loading', { megabytes: loadState.loadedMegabytes.toFixed(1) });
  else
    countText =
      t('finder.count', { count: matches.length, total: register.people.length }) +
      (filters.custom ? t('finder.fromDotField', { label: filters.custom.label(i18n) }) : '');

  return (
    <Section
      id="find"
      title={t('finder.title')}
      lede={t('finder.lede', { count: totalsOf(register).names })}
    >
      <div className="card finder">
        <div className="fview">
          <span className="fview-label">{t('finder.showAs')}</span>
          <div className="viewswitch" role="group" aria-label={t('finder.showAsLabel')}>
            {VIEWS.map((option) => (
              <button
                key={option}
                className={option === view ? 'on' : ''}
                aria-pressed={option === view}
                onClick={() => setView(option)}
              >
                {t(`finder.views.${option}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="fctl">
          <input
            type="search"
            dir="auto"
            placeholder={t('finder.searchPlaceholder')}
            aria-label={t('finder.searchLabel')}
            value={typedQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
          />
          <select
            aria-label={t('finder.governorate')}
            value={filters.governorate}
            onChange={(e) => updateFilter('governorate', e.target.value)}
          >
            <option value="">{t('finder.allGovernorates')}</option>
            {register &&
              GOVERNORATE_ORDER.map((name) => (
                <option key={name} value={register.governorates.indexOf(name)}>
                  {governorateName(name)}
                </option>
              ))}
          </select>
          <select
            aria-label={t('finder.branch')}
            value={filters.branch}
            onChange={(e) => updateFilter('branch', e.target.value)}
          >
            <option value="">{t('finder.allBranches')}</option>
            {branchOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button className="pill press" onClick={clearAll}>
            {t('finder.clear')}
          </button>
        </div>

        <div className="fcount">{countText}</div>

        {register && visible.length === 0 && <p className="note">{t('finder.noMatch')}</p>}
        {visible.length > 0 &&
          (view === 'table' ? (
            <PeopleTable people={visible} onOpen={openPerson} />
          ) : (
            <div className="res">
              {visible.map((person, i) => (
                <PersonCard key={person.index} person={person} order={i} onOpen={() => openPerson(person.index)} />
              ))}
            </div>
          ))}

        <Pager page={currentPage} pageCount={pageCount} onChange={changePage} />
      </div>
    </Section>
  );
}

function PersonCard({ person, order, onOpen }) {
  const i18n = useI18n();
  const { governorateName, branchName } = i18n;
  return (
    <button className="person" style={{ '--i': order }} onClick={onOpen}>
      <span className="pn ar">{person.name}</span>
      <span className="pm">
        <i className="dot" style={{ background: governorateColor(person.governorateSlot) }} />
        {governorateName(person.governorate)} · {branchName(person.branch)}
      </span>
      <span className="pm">
        {printedText(person, i18n)}
        {statusBadges(person, i18n).map((badge) => (
          <span key={badge.label}>
            {' · '}
            <span className={`badge ${badge.className}`}>{badge.label}</span>
          </span>
        ))}
      </span>
    </button>
  );
}

/** The same names as a table: one row each, clicking a row (or its name) opens the person. */
function PeopleTable({ people, onOpen }) {
  const i18n = useI18n();
  const { t, governorateName, branchName } = i18n;
  return (
    <div className="ptable-wrap">
      <table className="ptable">
        <thead>
          <tr>
            <th>{t('finder.columns.name')}</th>
            <th>{t('finder.columns.governorate')}</th>
            <th>{t('finder.columns.branch')}</th>
            <th>{t('finder.columns.printed')}</th>
            <th>{t('finder.columns.status')}</th>
          </tr>
        </thead>
        <tbody>
          {people.map((person) => (
            <tr key={person.index} onClick={() => onOpen(person.index)}>
              <td>
                {/* The name is a real button so the row can be opened with the keyboard too. */}
                <button className="ptable-name ar">
                  {person.name}
                </button>
              </td>
              <td className="nowrap">
                <i className="dot" style={{ background: governorateColor(person.governorateSlot) }} />{' '}
                {governorateName(person.governorate)}
              </td>
              <td>{branchName(person.branch)}</td>
              <td>
                {person.printedYears.length
                  ? person.printedYears.join(t('common.listSeparator'))
                  : t('finder.onlyAmending')}
              </td>
              <td className="nowrap">
                {statusBadges(person, i18n).map((badge) => (
                  <span key={badge.label} className={`badge ${badge.className}`}>
                    {badge.label}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function printedText(person, { t }) {
  return person.printedYears.length
    ? t('finder.printedIn', { years: person.printedYears.join(t('common.listSeparator')) })
    : t('finder.onlyAmending');
}

function statusBadges(person, { t }) {
  const badges = [];
  if (person.status & STATUS_STRUCK_OFF) badges.push({ label: t('common.struckOff'), className: 'b-strike' });
  if (person.status & STATUS_TRANSFERRED) badges.push({ label: t('common.transferred'), className: 'b-move' });
  return badges;
}
