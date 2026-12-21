import { useEffect, useRef, useState } from 'react';
import { useDialogs } from '../context/DialogContext.jsx';
import { useI18n } from '../i18n/i18n.js';
import { governorateColor } from '../utils/format.js';
import { decisionSourceLabelKey, decisionSourceUrl } from '../utils/gazette.js';
import { GazettePage, Overlay } from './Shared.jsx';

const ZOOM_LEVELS = [0.75, 1, 1.35, 1.8, 2.4];
const DEFAULT_ZOOM = 1; // index into ZOOM_LEVELS (100%)

/**
 * Page viewer for one decision's scanned Gazette pages.
 * `target` is { decision, startPage } or null when closed.
 */
export function GazetteViewer({ target, onClose }) {
  const { t, dir, arrows } = useI18n();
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

  // Keyboard: Escape closes, arrows turn pages (in Arabic, the left arrow is "next").
  // Re-subscribes on every render so goTo sees the current page.
  useEffect(() => {
    if (!target) return undefined;
    const step = dir === 'rtl' ? -1 : 1;
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') goTo(pageIndex + step);
      if (event.key === 'ArrowLeft') goTo(pageIndex - step);
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  });

  const page = pages[pageIndex];

  return (
    <Overlay isOpen={Boolean(target)} onClose={onClose} label={t('viewer.label')} zIndex={70}>
      {decision && (
        <>
          <div className="bar">
            <span className="tt">
              {t('viewer.title', { issue: decision.issue, year: decision.year })}
              {decision.number ? t('viewer.titleDecision', { number: decision.number }) : ''}
            </span>
            <button
              className="ib"
              aria-label={t('common.previousPage')}
              disabled={!pages.length || pageIndex === 0}
              onClick={() => goTo(pageIndex - 1)}
            >
              {arrows.previous}
            </button>
            <span className="note">
              {pages.length ? t('viewer.counter', { page, position: pageIndex + 1, pageCount: pages.length }) : ''}
            </span>
            <button
              className="ib"
              aria-label={t('common.nextPage')}
              disabled={!pages.length || pageIndex >= pages.length - 1}
              onClick={() => goTo(pageIndex + 1)}
            >
              {arrows.next}
            </button>
            <button
              className="ib"
              aria-label={t('viewer.zoomOut')}
              disabled={zoom === 0}
              onClick={() => setZoom((z) => Math.max(0, z - 1))}
            >
              −
            </button>
            <button
              className="ib"
              aria-label={t('viewer.zoomIn')}
              disabled={zoom === ZOOM_LEVELS.length - 1}
              onClick={() => setZoom((z) => Math.min(ZOOM_LEVELS.length - 1, z + 1))}
            >
              +
            </button>
            <button className="ib" aria-label={t('common.close')} data-close onClick={onClose}>
              ✕
            </button>
          </div>

          <div className="vscroll">
            {pages.length ? (
              <div
                key={`${decision.id}-${page}`} // remount so the page-in animation replays
                className="pgwrap"
                style={{ '--dir': direction, width: `${Math.round(ZOOM_LEVELS[zoom] * 100)}%` }}
              >
                <GazettePage decision={decision} page={page} className="pgv" />
              </div>
            ) : (
              <p className="note vempty">{t('viewer.noScan')}</p>
            )}
          </div>

          {pages.length > 1 && (
            <div className="strip-thumbs">
              {pages.map((p, i) => (
                <button
                  key={p}
                  ref={i === pageIndex ? activeThumbRef : undefined}
                  className={i === pageIndex ? 'on' : undefined}
                  aria-label={t('viewer.thumbnail', { page: p })}
                  onClick={() => goTo(i)}
                >
                  <GazettePage decision={decision} page={p} className="pgt" />
                </button>
              ))}
            </div>
          )}

          <div className="vfoot">
            <a href={decisionSourceUrl(decision)} target="_blank" rel="noreferrer">
              {t(decisionSourceLabelKey(decision))} ↗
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
 * `isUnderViewer` is true while the page viewer is open on top of it; Escape then closes only the viewer.
 */
export function PersonDialog({ person, register, isUnderViewer, onClose }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!person || isUnderViewer) return undefined;
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [person, isUnderViewer, onClose]);

  return (
    <Overlay isOpen={Boolean(person)} onClose={onClose} label={t('person.label')} boxStyle={{ width: 'min(640px,100%)' }}>
      <div className="bar">
        <span className="tt">{t('person.title')}</span>
        <button className="ib" aria-label={t('common.close')} data-close onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="pbody">{person && <PersonDetails person={person} register={register} />}</div>
    </Overlay>
  );
}

function PersonDetails({ person, register }) {
  const { openDecision } = useDialogs();
  const { t, formatDate, governorateName, branchName, isBranchTranslated, eventKind } = useI18n();
  const printings = [...person.printings].sort((a, b) => a.year - b.year);
  const events = person.eventIndexes.map((i) => register.events[i]);

  /** Opens the scan if we hold one, otherwise the decision's source online. */
  function openSource(decisionId, page) {
    const decision = register.decisionsById.get(String(decisionId));
    if (!decision) return;
    if (decision.scannedPages.length) openDecision(decision.id, page);
    else window.open(decisionSourceUrl(decision), '_blank');
  }

  const sourceLabel = (decisionId) =>
    register.decisionsById.get(String(decisionId))?.scannedPages.length ? t('common.openPage') : t('common.issueLink');

  return (
    <>
      <h3 className="ar">{person.name}</h3>
      <p className="note pmeta">
        <i className="dot" style={{ background: governorateColor(person.governorateSlot) }} />{' '}
        {governorateName(person.governorate)} · {branchName(person.branch)}
        {isBranchTranslated(person.branch) && (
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
              {t('person.issue', { issue: printing.issue })}
              {printing.page ? t('person.issuePage', { page: printing.page }) : ''}
              {decision?.number ? t('person.decision', { number: decision.number }) : ''}
              <br />
              <span className="note">{t('person.onPrintedTable')}</span>
            </span>
            <button className="scanbtn" onClick={() => openSource(printing.decisionId, printing.page)}>
              {sourceLabel(printing.decisionId)}
            </button>
          </div>
        );
      })}

      {events.map((event, i) => (
        <div className="pt" key={`e${i}`}>
          <span className="y small">{event.year}</span>
          <span>
            <span className={`badge ${eventKind(event.kind).badgeClass}`}>{eventKind(event.kind).label}</span>{' '}
            {t('person.eventDecision', { number: event.dec_no || '—', date: formatDate(event.dec_date) })}
            <br />
            <span className="note">
              {t('person.eventIssue', { issue: event.issue, page: event.page ?? '—' })}
              {event.wrong_name && (
                <>
                  {t('person.printedAs')}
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
