import { useEffect, useMemo, useRef, useState } from 'react';
import { EVENT_KIND_ORDER } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { totalsOf } from '../hooks/useRegisterData.js';
import { useI18n } from '../i18n/i18n.js';
import { normalizeArabic } from '../utils/format.js';
import { KIND_ICONS } from './icons.jsx';
import { Pager, Section } from './Shared.jsx';

const ROWS_PER_PAGE = 12;
const AUTOPLAY_STAGGER_MS = 90;
const OPEN_PAGE_DELAY_MS = 700; // let the replay animation run before the viewer opens
const SEARCH_DEBOUNCE_MS = 150;

const eventDate = (e) => e.dec_date || e.issue_date || '';

/**
 * True when a change matches the search: part of its name (or the misprinted name it corrects),
 * with the same spelling-variant folding as "Find a name", or exactly its decision number, issue or year.
 */
function matchesSearch(event, query) {
  const key = normalizeArabic(query);
  if (!key) return true;
  const exact = query.trim();
  return (
    normalizeArabic(event.name).includes(key) ||
    normalizeArabic(event.wrong_name).includes(key) ||
    String(event.dec_no ?? '') === exact ||
    String(event.issue ?? '') === exact ||
    String(event.year ?? '') === exact
  );
}

export function MovesSection({ register }) {
  const { t, eventKind } = useI18n();
  const [kind, setKind] = useState('شطب');
  const [page, setPage] = useState(1);
  const [typedQuery, setTypedQuery] = useState('');
  const [query, setQuery] = useState('');
  const ledgerRef = useRef(null);

  // Wait for a pause in typing before filtering.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typedQuery), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typedQuery]);

  // Every change that matches the search (all of them when the box is empty), with its position in the data.
  const matching = useMemo(() => {
    if (!register) return [];
    return register.events.map((event, index) => ({ event, index })).filter(({ event }) => matchesSearch(event, query));
  }, [register, query]);

  // Shown on the kind cards: while searching, these are the matches of each kind.
  const countByKind = useMemo(() => {
    const counts = {};
    matching.forEach(({ event }) => (counts[event.kind] = (counts[event.kind] || 0) + 1));
    return counts;
  }, [matching]);

  const rows = useMemo(
    () =>
      matching
        .filter(({ event }) => event.kind === kind)
        .sort((a, b) => eventDate(b.event).localeCompare(eventDate(a.event))),
    [matching, kind],
  );

  const pageCount = Math.ceil(rows.length / ROWS_PER_PAGE);
  const visibleRows = rows.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  function selectKind(nextKind) {
    setKind(nextKind);
    setPage(1);
  }

  function handleSearch(value) {
    setTypedQuery(value);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    ledgerRef.current.scrollIntoView({ block: 'nearest' });
  }

  return (
    <Section
      id="moves"
      title={t('moves.title', { count: totalsOf(register).events })}
      lede={t('moves.lede')}
    >
      <div className="kinds">
        {EVENT_KIND_ORDER.map((k) => {
          const { color, softColor, label, description } = eventKind(k);
          return (
            <button
              key={k}
              className={`kind press${k === kind ? ' on' : ''}`}
              style={{ '--k': color, '--ks': softColor }}
              onClick={() => selectKind(k)}
            >
              <span className="ic">{KIND_ICONS[k]}</span>
              <b>{countByKind[k] || 0}</b>
              <span>{label}</span>
              <small>{description}</small>
            </button>
          );
        })}
      </div>

      <div className="card ledger" ref={ledgerRef}>
        <div className="actl ledger-search">
          <input
            type="search"
            dir="auto"
            placeholder={t('moves.searchPlaceholder')}
            aria-label={t('moves.searchLabel')}
            value={typedQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
          {query.trim() && (
            <span className="note">
              {t('moves.matchCount', { count: matching.length, total: register?.events.length ?? 0 })}
            </span>
          )}
        </div>
        {register && rows.length === 0 && (
          <p className="note ledger-empty">
            {query.trim() ? t('moves.noMatchInKind', { kind: eventKind(kind).label }) : t('moves.empty')}
          </p>
        )}
        {/* key: remount rows on a new kind/page so each one replays its animation */}
        {visibleRows.map(({ event, index }, position) => (
          <LedgerRow key={`${kind}-${page}-${index}`} event={event} autoplayDelay={position * AUTOPLAY_STAGGER_MS} />
        ))}
        <Pager page={page} pageCount={pageCount} onChange={changePage} />
      </div>
    </Section>
  );
}

/** One change, with its replay animation (arrow hop, typed correction or slide-in). */
function LedgerRow({ event, autoplayDelay }) {
  const { openDecision } = useDialogs();
  const { t, formatDate, eventKind } = useI18n();
  const rowRef = useRef(null);
  const kind = eventKind(event.kind);

  // Restarting a CSS animation means removing its class, forcing a reflow, and adding it back.
  function replay() {
    const row = rowRef.current;
    if (!row) return;
    row.classList.remove('play');
    void row.offsetWidth;
    row.classList.add('play');
  }

  useEffect(() => {
    const timer = setTimeout(replay, autoplayDelay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleClick() {
    replay();
    setTimeout(() => openDecision(event.did, event.page), OPEN_PAGE_DELAY_MS);
  }

  return (
    <div
      className="lrow"
      ref={rowRef}
      tabIndex={0}
      role="button"
      aria-label={t('moves.rowLabel', { kind: kind.label })}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <EventName event={event} />
      <span className="lwhat">
        <EventDetail event={event} />
      </span>
      <span className="ldec">
        {t('moves.decisionLine', { number: event.dec_no || '—', date: formatDate(event.dec_date) })}
        <br />
        {t('moves.issueLine', { issue: event.issue, year: event.year, page: event.page ?? '—' })}
      </span>
      <span className={`badge ${kind.badgeClass}`}>{kind.label}</span>
    </div>
  );
}

function EventName({ event }) {
  if (event.kind === 'تصحيح') {
    return (
      <span className="lname ar">
        <span className="typed">{event.name}</span>
      </span>
    );
  }
  if (event.kind === 'إلحاق') return <span className="lname ar slidein">{event.name}</span>;
  return <span className="lname ar">{event.name}</span>;
}

function EventDetail({ event }) {
  const { t, branchName, governorateName, arrows } = useI18n();
  if (event.kind === 'نقل') {
    const from = [event.from_branch || event.branch, event.from_gov || event.gov];
    const to = [event.to_branch, event.to_gov];
    const describe = ([branch, governorate]) =>
      [branch && branchName(branch), governorate && governorateName(governorate)].filter(Boolean).join(t('common.listSeparator')) || '—';

    return (
      <span className="move">
        <span className="chip">{describe(from)}</span>
        <span className="arrow">{arrows.forward}</span>
        <span className="chip to">{describe(to)}</span>
      </span>
    );
  }

  if (event.kind === 'تصحيح') {
    return (
      <span>
        {t('moves.printedAs')}{' '}
        <span className="ar muted">{event.wrong_name || '—'}</span>
      </span>
    );
  }

  const where = [event.branch && branchName(event.branch), event.gov && governorateName(event.gov)]
    .filter(Boolean)
    .join(t('common.listSeparator'));
  return (
    <span>
      {where || t('common.branchNotStated')}
      {event.reason && (
        <>
          {' · '}
          <span className="ar">{event.reason}</span>
        </>
      )}
    </span>
  );
}
