import { useEffect, useRef, useState } from 'react';
import { EVENT_KINDS } from '../constants/labels.js';
import { branchEnglishName, branchLabel, formatDate, governorateColor, governorateName } from '../utils/format.js';
import { eljarideIssueUrl } from '../utils/gazette.js';
import { GazettePage, Overlay } from './Shared.jsx';

const ZOOM_LEVELS = [0.75, 1, 1.35, 1.8, 2.4];
const DEFAULT_ZOOM = 1; // index into ZOOM_LEVELS (100%)

/**
 * Page viewer for one decision's scanned Gazette pages.
 * `target` is { decision, startPage } or null when closed.
 */
export function GazetteViewer({ target, sprites, onClose }) {
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [direction, setDirection] = useState(1); // which way the page slides in
  const activeThumbRef = useRef(null);

  const decision = target?.decision;
  const pages = decision?.scannedPages ?? [];

  // Reset to the requested page each time the viewer opens.
  useEffect(() => {
    if (!target) return;
    setPageIndex(Math.max(0, target.decision.scannedPages.indexOf(target.startPage)));
    setZoom(DEFAULT_ZOOM);
    setDirection(1);
  }, [target]);

  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pageIndex, target]);

  function goTo(index) {
    if (index < 0 || index >= pages.length) return;
    setDirection(index > pageIndex ? 1 : -1);
    setPageIndex(index);
  }

  // Keyboard: Escape closes, arrows turn pages.
  useEffect(() => {
    if (!target) return undefined;
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') goTo(pageIndex + 1);
      if (event.key === 'ArrowLeft') goTo(pageIndex - 1);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  });

  const page = pages[pageIndex];

  return (
    <Overlay id="viewer" isOpen={Boolean(target)} onClose={onClose} label="Gazette page viewer" zIndex={70}>
      {decision && (
        <>
          <div className="bar">
            <span className="tt">
              Official Gazette, issue {decision.issue} of {decision.year}
              {decision.number ? ` · decision ${decision.number}` : ''}
            </span>
            <button
              className="ib"
              aria-label="Previous page"
              disabled={!pages.length || pageIndex === 0}
              onClick={() => goTo(pageIndex - 1)}
            >
              ‹
            </button>
            <span className="note">{pages.length ? `p. ${page} · ${pageIndex + 1}/${pages.length}` : ''}</span>
            <button
              className="ib"
              aria-label="Next page"
              disabled={!pages.length || pageIndex >= pages.length - 1}
              onClick={() => goTo(pageIndex + 1)}
            >
              ›
            </button>
            <button
              className="ib"
              aria-label="Zoom out"
              disabled={zoom === 0}
              onClick={() => setZoom((z) => Math.max(0, z - 1))}
            >
              −
            </button>
            <button
              className="ib"
              aria-label="Zoom in"
              disabled={zoom === ZOOM_LEVELS.length - 1}
              onClick={() => setZoom((z) => Math.min(ZOOM_LEVELS.length - 1, z + 1))}
            >
              +
            </button>
            <button className="ib" aria-label="Close" data-close onClick={onClose}>
              ✕
            </button>
          </div>

          <div className="vscroll" id="vs">
            {pages.length ? (
              <div
                key={`${decision.id}-${page}`} // remount so the page-in animation replays
                className="pgwrap"
                style={{ '--dir': direction, width: `${Math.round(ZOOM_LEVELS[zoom] * 100)}%` }}
              >
                <GazettePage sprites={sprites} decisionId={decision.id} page={page} className="pgv" />
              </div>
            ) : (
              <p className="note" style={{ padding: '40px 10px' }}>
                We hold no scan of this decision. Open the issue on eljaride.org below.
              </p>
            )}
          </div>

          <div className="strip-thumbs" id="vth" style={{ display: pages.length > 1 ? 'flex' : 'none' }}>
            {pages.map((p, i) => (
              <button
                key={p}
                ref={i === pageIndex ? activeThumbRef : undefined}
                className={i === pageIndex ? 'on' : undefined}
                aria-label={`Page ${p}`}
                onClick={() => goTo(i)}
              >
                <GazettePage sprites={sprites} decisionId={decision.id} page={p} className="pgt" />
              </button>
            ))}
          </div>

          <div className="vfoot">
            <span className="ar" style={{ fontWeight: 600 }}>
              {decision.title}
            </span>
            <a href={eljarideIssueUrl(decision.year, decision.issue)} target="_blank" rel="noreferrer">
              Open the issue on eljaride.org ↗
            </a>
          </div>
        </>
      )}
    </Overlay>
  );
}

/**
 * "Where this name was printed": every printing of a name and every change made to it,
 * each with a button to open its Gazette page.
 */
export function PersonDialog({ person, register, onClose, onOpenDecision }) {
  // Escape closes this dialog only when the viewer (which sits on top) is not open.
  useEffect(() => {
    if (!person) return undefined;
    function handleKey(event) {
      if (event.key === 'Escape' && !document.getElementById('viewer').classList.contains('show')) onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [person, onClose]);

  return (
    <Overlay
      id="pview"
      isOpen={Boolean(person)}
      onClose={onClose}
      label="Name details"
      boxStyle={{ width: 'min(640px,100%)' }}
    >
      <div className="bar">
        <span className="tt">Where this name was printed</span>
        <button className="ib" aria-label="Close" data-close onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="pbody" id="pbody">
        {person && <PersonDetails person={person} register={register} onOpenDecision={onOpenDecision} />}
      </div>
    </Overlay>
  );
}

function PersonDetails({ person, register, onOpenDecision }) {
  const printings = [...person.printings].sort((a, b) => a.year - b.year);
  const events = person.eventIndexes.map((i) => register.events[i]);
  const englishBranch = branchEnglishName(person.branch);

  /** Opens the scan if we hold one, otherwise the issue on eljaride.org. */
  function openSource(decisionId, page) {
    const decision = register.decisionsById.get(String(decisionId));
    if (!decision) return;
    if (decision.scannedPages.length) onOpenDecision(decision.id, page);
    else window.open(eljarideIssueUrl(decision.year, decision.issue), '_blank');
  }

  const sourceLabel = (decisionId) =>
    register.decisionsById.get(String(decisionId))?.scannedPages.length ? 'Open page' : 'Issue ↗';

  return (
    <>
      <h3 className="ar">{person.name}</h3>
      <p className="note" style={{ margin: '4px 0 12px' }}>
        <i className="dot" style={{ background: governorateColor(person.governorateSlot) }} />{' '}
        {governorateName(person.governorate)} · {branchLabel(person.branch)}
        {englishBranch && person.branch && (
          <>
            {' '}
            <span className="ar">({person.branch})</span>
          </>
        )}
      </p>

      {printings.map((printing, i) => {
        const decision = register.decisionsById.get(String(printing.decisionId));
        return (
          <div className="pt" key={`p${i}`}>
            <span className="y">{printing.year}</span>
            <span>
              Issue {printing.issue}
              {printing.page ? `, page ${printing.page}` : ''}
              {decision?.number ? ` · decision ${decision.number}` : ''}
              <br />
              <span className="note">On the printed table</span>
            </span>
            <button className="scanbtn" onClick={() => openSource(printing.decisionId, printing.page)}>
              {sourceLabel(printing.decisionId)}
            </button>
          </div>
        );
      })}

      {events.map((event, i) => (
        <div className="pt" key={`e${i}`}>
          <span className="y" style={{ fontSize: 15 }}>
            {event.year}
          </span>
          <span>
            <span className={`badge ${EVENT_KINDS[event.kind].badgeClass}`}>{EVENT_KINDS[event.kind].label}</span>{' '}
            decision {event.dec_no || '—'}, {formatDate(event.dec_date)}
            <br />
            <span className="note">
              Issue {event.issue}, page {event.page ?? '—'}
              {event.wrong_name && (
                <>
                  {' · printed as '}
                  <span className="ar">{event.wrong_name}</span>
                </>
              )}
            </span>
          </span>
          <button className="scanbtn" onClick={() => openSource(event.did, event.page)}>
            {sourceLabel(event.did)}
          </button>
        </div>
      ))}
    </>
  );
}
