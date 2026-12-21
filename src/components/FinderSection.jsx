import { useEffect, useMemo, useState } from 'react';
import { GOVERNORATE_ORDER, STATUS_STRUCK_OFF, STATUS_TRANSFERRED } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { totalsOf } from '../hooks/useRegisterData.js';
import {
  branchEnglishName,
  branchLabel,
  formatNumber,
  governorateColor,
  governorateName,
  normalizeArabic,
} from '../utils/format.js';
import { Pager, Section } from './Shared.jsx';

const RESULTS_PER_PAGE = 24;
const SEARCH_DEBOUNCE_MS = 140;

const EMPTY_FILTERS = { query: '', governorate: '', branch: '', custom: null };

/** How the results are shown: as cards or as a table. The choice is remembered in the browser. */
const VIEWS = [
  { value: 'cards', label: 'Cards' },
  { value: 'table', label: 'Table' },
];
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
        const english = branchEnglishName(arabic);
        return { value: branchIndex, label: `${english ? `${english} · ${arabic}` : arabic} (${count})` };
      });
  }, [register]);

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
  if (loadState.status === 'error') countText = 'Could not load the register data. Reload the page to try again.';
  else if (!register) countText = `Loading the register… ${loadState.loadedMegabytes.toFixed(1)} MB`;
  else
    countText = `${formatNumber(matches.length)} of ${formatNumber(register.people.length)} names${
      filters.custom ? ` · ${filters.custom.label} (from the dot field)` : ''
    }`;

  return (
    <Section
      id="find"
      title="Find a name"
      lede={`Search all ${formatNumber(totalsOf(register).names)} names as the Gazette printed them, in Arabic. Spelling variants of alef, hamza, taa marbuta and yaa are matched, as on Gherbal. Open a name to see every time it was printed and every change made to it, with the pages.`}
    >
      <div className="card finder">
        <div className="fview">
          <span className="fview-label">Show as</span>
          <div className="viewswitch" role="group" aria-label="Show results as">
            {VIEWS.map((option) => (
              <button
                key={option.value}
                className={option.value === view ? 'on' : ''}
                aria-pressed={option.value === view}
                onClick={() => setView(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="fctl">
          <input
            type="search"
            dir="auto"
            placeholder="Type part of a name, e.g. حداد"
            aria-label="Search names"
            value={typedQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
          />
          <select
            aria-label="Governorate"
            value={filters.governorate}
            onChange={(e) => updateFilter('governorate', e.target.value)}
          >
            <option value="">All governorates</option>
            {register &&
              GOVERNORATE_ORDER.map((name) => (
                <option key={name} value={register.governorates.indexOf(name)}>
                  {governorateName(name)}
                </option>
              ))}
          </select>
          <select
            aria-label="Branch"
            value={filters.branch}
            onChange={(e) => updateFilter('branch', e.target.value)}
          >
            <option value="">All branches</option>
            {branchOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button className="pill press" onClick={clearAll}>
            Clear
          </button>
        </div>

        <div className="fcount">{countText}</div>

        {register && visible.length === 0 && <p className="note">No name matches. Try fewer letters.</p>}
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
  return (
    <button className="person" style={{ '--i': order }} onClick={onOpen}>
      <span className="pn ar">{person.name}</span>
      <span className="pm">
        <i className="dot" style={{ background: governorateColor(person.governorateSlot) }} />
        {governorateName(person.governorate)} · {branchLabel(person.branch)}
      </span>
      <span className="pm">
        {printedText(person)}
        {statusBadges(person).map((badge) => (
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
  return (
    <div className="ptable-wrap">
      <table className="ptable">
        <thead>
          <tr>
            <th>Name</th>
            <th>Governorate</th>
            <th>Branch</th>
            <th>Printed</th>
            <th>Status</th>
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
              <td>{branchLabel(person.branch)}</td>
              <td>{person.printedYears.length ? person.printedYears.join(', ') : 'Only in an amending decision'}</td>
              <td className="nowrap">
                {statusBadges(person).map((badge) => (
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

function printedText(person) {
  return person.printedYears.length ? `Printed ${person.printedYears.join(', ')}` : 'Only in an amending decision';
}

function statusBadges(person) {
  const badges = [];
  if (person.status & STATUS_STRUCK_OFF) badges.push({ label: 'Struck off', className: 'b-strike' });
  if (person.status & STATUS_TRANSFERRED) badges.push({ label: 'Transferred', className: 'b-move' });
  return badges;
}
