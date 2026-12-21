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

/**
 * Search across every name.
 * `preset` comes from a click on the dot field (home page): { filter, version }. A new version replaces the filters.
 */
export function FinderSection({ register, loadState, preset }) {
  const { openPerson } = useDialogs();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [typedQuery, setTypedQuery] = useState('');
  const [page, setPage] = useState(1);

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

        <div className="res">
          {register && visible.length === 0 && <p className="note">No name matches. Try fewer letters.</p>}
          {visible.map((person, i) => (
            <PersonCard key={person.index} person={person} order={i} onOpen={() => openPerson(person.index)} />
          ))}
        </div>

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
        {person.printedYears.length ? `Printed ${person.printedYears.join(', ')}` : 'Only in an amending decision'}
        {person.status & STATUS_STRUCK_OFF ? (
          <>
            {' · '}
            <span className="badge b-strike">Struck off</span>
          </>
        ) : null}
        {person.status & STATUS_TRANSFERRED ? (
          <>
            {' · '}
            <span className="badge b-move">Transferred</span>
          </>
        ) : null}
      </span>
    </button>
  );
}
