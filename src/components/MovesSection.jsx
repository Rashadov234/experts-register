import { useEffect, useMemo, useRef, useState } from 'react';
import { EVENT_KIND_ORDER, EVENT_KINDS } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { branchLabel, formatDate, governorateName } from '../utils/format.js';
import { KIND_ICONS } from './icons.jsx';
import { Pager, Section } from './Shared.jsx';

const ROWS_PER_PAGE = 12;
const AUTOPLAY_STAGGER_MS = 90;
const OPEN_PAGE_DELAY_MS = 700; // let the replay animation run before the viewer opens

const eventDate = (e) => e.dec_date || e.issue_date || '';

export function MovesSection({ register }) {
  const [kind, setKind] = useState('شطب');
  const [page, setPage] = useState(1);
  const ledgerRef = useRef(null);

  const countByKind = useMemo(() => {
    const counts = {};
    register?.events.forEach((e) => (counts[e.kind] = (counts[e.kind] || 0) + 1));
    return counts;
  }, [register]);

  const rows = useMemo(() => {
    if (!register) return [];
    return register.events
      .map((event, index) => ({ event, index }))
      .filter(({ event }) => event.kind === kind)
      .sort((a, b) => eventDate(b.event).localeCompare(eventDate(a.event)));
  }, [register, kind]);

  const pageCount = Math.ceil(rows.length / ROWS_PER_PAGE);
  const visibleRows = rows.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  function selectKind(nextKind) {
    setKind(nextKind);
    setPage(1);
  }

  function changePage(nextPage) {
    setPage(nextPage);
    ledgerRef.current.scrollIntoView({ block: 'nearest' });
  }

  return (
    <Section
      id="moves"
      title="After print: 269 changes to the register"
      lede="The printed tables are amended by later decisions. Strike-offs are by far the most common change, and many name a request by the expert. Pick a kind of change, then click any line to replay it and open its page."
    >
      <div className="kinds">
        {EVENT_KIND_ORDER.map((k) => (
          <button
            key={k}
            className={`kind press${k === kind ? ' on' : ''}`}
            style={{ '--k': EVENT_KINDS[k].color, '--ks': EVENT_KINDS[k].softColor }}
            onClick={() => selectKind(k)}
          >
            <span className="ic">{KIND_ICONS[k]}</span>
            <b>{countByKind[k] || 0}</b>
            <span>{EVENT_KINDS[k].label}</span>
            <small>{EVENT_KINDS[k].description}</small>
          </button>
        ))}
      </div>

      <div className="card ledger" ref={ledgerRef}>
        {/* key: remount rows on a new kind/page so each one replays its animation */}
        {visibleRows.map(({ event, index }, position) => (
          <LedgerRow key={`${kind}-${page}-${index}`} event={event} autoplayDelay={position * AUTOPLAY_STAGGER_MS} />
        ))}
        <Pager page={page} pageCount={pageCount} onChange={changePage} />
      </div>
    </Section>
  );
}

/** One change, with its replay animation (strike-through, arrow hop, typed correction or slide-in). */
function LedgerRow({ event, autoplayDelay }) {
  const { openDecision } = useDialogs();
  const rowRef = useRef(null);
  const kind = EVENT_KINDS[event.kind];

  // Restarting a CSS animation means removing its class, forcing a reflow, and adding it back.
  function replay() {
    const row = rowRef.current;
    if (!row) return;
    row.classList.remove('play');
    void row.offsetWidth;
    row.classList.add('play');

    if (event.kind === 'شطب') {
      const name = row.querySelector('.lname');
      name.classList.remove('strike');
      void name.offsetWidth;
      name.classList.add('strike');
    }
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
      aria-label={`${kind.label}: replay and open its page`}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <EventName event={event} />
      <span className="lwhat">
        <EventDetail event={event} />
      </span>
      <span className="ldec">
        Decision {event.dec_no || '—'} · {formatDate(event.dec_date)}
        <br />
        Issue {event.issue}/{event.year} · p. {event.page ?? '—'}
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
  if (event.kind === 'نقل') {
    const from = [event.from_branch || event.branch, event.from_gov || event.gov];
    const to = [event.to_branch, event.to_gov];
    const describe = ([branch, governorate]) =>
      [branch && branchLabel(branch), governorate && governorateName(governorate)].filter(Boolean).join(', ') || '—';

    return (
      <span className="move">
        <span className="chip">{describe(from)}</span>
        <span className="arrow">→</span>
        <span className="chip to">{describe(to)}</span>
      </span>
    );
  }

  if (event.kind === 'تصحيح') {
    return (
      <span>
        Printed as{' '}
        <span className="ar" style={{ textDecoration: 'line-through', color: 'var(--muted)' }}>
          {event.wrong_name || '—'}
        </span>
      </span>
    );
  }

  const where = [event.branch && branchLabel(event.branch), event.gov && governorateName(event.gov)]
    .filter(Boolean)
    .join(', ');
  return (
    <span>
      {where || 'Branch not stated'}
      {event.reason && (
        <>
          {' · '}
          <span className="ar">{event.reason}</span>
        </>
      )}
    </span>
  );
}
