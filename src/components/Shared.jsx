import { useEffect, useRef } from 'react';
import { gazettePageUrl } from '../utils/gazette.js';
import { useReveal } from '../hooks/usePageEffects.js';
import { useI18n } from '../i18n/i18n.js';

/**
 * One scanned Gazette page of `decision`, or an empty placeholder if we hold no scan of it.
 * `className` picks the size: "pgv" (full page), "pgc" (card thumbnail), "pgt" (viewer strip);
 * the two small sizes load the page's thumbnail.
 */
export function GazettePage({ decision, page, className = 'pgv' }) {
  const { t } = useI18n();
  if (!decision?.scannedPages.includes(page)) return <span className={`${className} none`} />;
  return (
    <img
      className={className}
      src={gazettePageUrl(decision.id, page, { thumbnail: className !== 'pgv' })}
      alt={t('common.gazettePage', { page })}
      loading="lazy"
      decoding="async"
    />
  );
}

/** A page section with the accent-bar heading and the scroll-in fade. */
export function Section({ id, title, lede, children }) {
  const ref = useReveal();
  return (
    <section className="sec reveal" id={id} ref={ref}>
      <div className="wrap">
        <h2 className="sec-h">{title}</h2>
        {lede && <p className="sec-lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}

/** "‹  page 2 of 9  ›" */
export function Pager({ page, pageCount, onChange, children }) {
  const { t, arrows } = useI18n();
  if (pageCount <= 1) return null;
  return (
    <div className="pager">
      <button disabled={page <= 1} aria-label={t('common.previousPage')} onClick={() => onChange(page - 1)}>
        {arrows.previous}
      </button>
      <span className="note">{t('common.pageOf', { page, pageCount })}</span>
      <button disabled={page >= pageCount} aria-label={t('common.nextPage')} onClick={() => onChange(page + 1)}>
        {arrows.next}
      </button>
      {children}
    </div>
  );
}

/**
 * Modal overlay used by both dialogs.
 * Handles: backdrop click to close, locking page scroll, focusing the close button,
 * and giving focus back to whatever was focused before it opened.
 */
export function Overlay({ isOpen, onClose, label, zIndex, boxStyle, children }) {
  const previousFocus = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocus.current = document.activeElement;
    document.body.style.overflow = 'hidden';
    boxRef.current?.querySelector('[data-close]')?.focus();

    return () => {
      if (!document.querySelector('.ov.show')) document.body.style.overflow = '';
      previousFocus.current?.focus?.();
    };
  }, [isOpen]);

  return (
    <div
      className={`ov${isOpen ? ' show' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      style={zIndex ? { zIndex } : undefined}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="box" ref={boxRef} style={boxStyle}>
        {children}
      </div>
    </div>
  );
}
