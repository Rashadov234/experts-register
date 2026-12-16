import { useEffect, useMemo, useRef, useState } from 'react';
import { DECISION_TYPE_NAMES } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { useOnFirstVisible } from '../hooks/usePageEffects.js';
import { formatDate, formatNumber, plural } from '../utils/format.js';
import { GazettePage, Section } from './Shared.jsx';

const DEFAULT_YEAR = 2010;
const MAX_BAR_HEIGHT = 140; // px
const MAX_STAMPS = 19; // dots per column before they are capped
const THUMBNAILS_PER_CARD = 5;

/** Groups decisions by publication year, every year from first to last: { 1945: { namesRead, decisions: [...] }, ... } */
function groupByYear(decisions, firstYear, lastYear) {
  const byYear = {};
  for (let year = firstYear; year <= lastYear; year++) byYear[year] = { namesRead: 0, decisions: [] };
  decisions.forEach((d) => {
    if (!byYear[d.year]) return;
    byYear[d.year].namesRead += d.namesRead;
    byYear[d.year].decisions.push(d);
  });
  return byYear;
}

export function YearsSection({ register }) {
  const [selectedYear, setSelectedYear] = useState(DEFAULT_YEAR);
  const [chartVisible, setChartVisible] = useState(false);
  const [barsGrown, setBarsGrown] = useState(false);
  const scrollRef = useRef(null);

  const byYear = useMemo(() => {
    if (!register) return null;
    const { firstYear, lastYear } = register.totals;
    return groupByYear(register.decisions, firstYear, lastYear);
  }, [register]);
  const years = byYear ? Object.keys(byYear).map(Number) : [];
  const maxNames = byYear ? Math.max(...years.map((y) => byYear[y].namesRead)) : 1;

  // Bars grow from zero the first time the chart scrolls into view (once the data is there).
  const rowRef = useOnFirstVisible(() => setChartVisible(true));
  useEffect(() => {
    if (!chartVisible || !byYear) return undefined;
    const frame = requestAnimationFrame(() => setBarsGrown(true));
    return () => cancelAnimationFrame(frame);
  }, [chartVisible, byYear]);

  // Start scrolled to the most recent years on narrow screens.
  useEffect(() => {
    if (byYear && scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, [byYear]);

  return (
    <Section
      id="years"
      title="The register is reprinted, not updated"
      lede="Bars show how many names were read from each year's Gazette; dots stack one per decision. Most names arrive in a few complete reprints (1991–92, 1998, 2010 and 2011), with small annexes and strike-offs in between. Click a year to deal out its decisions, then open any one to read its pages."
    >
      <div className="card tl">
        <div className="tl-scroll" ref={scrollRef}>
          <div className="tl-row" ref={rowRef}>
            {byYear &&
              years.map((year, i) => {
                const { namesRead, decisions } = byYear[year];
                const barHeight = namesRead ? Math.max(3, Math.sqrt(namesRead / maxNames) * MAX_BAR_HEIGHT) : 0;
                return (
                  <button
                    key={year}
                    className={`yr${selectedYear === year ? ' on' : ''}`}
                    aria-label={`${year}: ${decisions.length} decisions, ${formatNumber(namesRead)} names read`}
                    disabled={!decisions.length}
                    onClick={() => setSelectedYear(year)}
                  >
                    <span className="stamps">
                      {decisions.slice(0, MAX_STAMPS).map((d) => (
                        <i key={d.id} />
                      ))}
                    </span>
                    <span
                      className={`bar${namesRead ? '' : ' empty'}`}
                      style={{
                        height: barsGrown ? barHeight : 0,
                        transitionDelay: `${i * 12}ms`,
                      }}
                    />
                  </button>
                );
              })}
          </div>
          <div className="tl-axis">
            {years.map((year) => (
              <span key={year}>{year % 5 === 0 ? year : ''}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="card yearpanel" aria-live="polite">
        {byYear && <YearPanel year={selectedYear} data={byYear[selectedYear]} />}
      </div>
    </Section>
  );
}

/** The selected year's decisions, dealt out as cards. `key` restarts the deal animation on change. */
function YearPanel({ year, data }) {
  const { openDecision } = useDialogs();
  const sorted = [...data.decisions].sort(
    (a, b) => b.namesRead - a.namesRead || (a.publishedOn < b.publishedOn ? -1 : 1),
  );

  return (
    <>
      <div className="yp-head">
        <h3>{year}</h3>
        <span className="note">
          {plural(data.decisions.length, 'decision')} · {formatNumber(data.namesRead)} names read
          {data.namesRead ? '' : ' (only amendments or rules this year)'}
        </span>
      </div>
      <div className="fan" key={year}>
        {sorted.map((decision, i) => (
          <DecisionCard
            key={decision.id}
            decision={decision}
            order={i}
            onOpen={() => openDecision(decision.id)}
          />
        ))}
      </div>
    </>
  );
}

function DecisionCard({ decision, order, onOpen }) {
  const pages = decision.scannedPages;
  return (
    <button
      className="dcard"
      // --i staggers the deal animation, --r gives each card a slightly different tilt.
      style={{ '--i': order, '--r': ((order % 5) - 2) * 2 }}
      onClick={onOpen}
    >
      <span className="meta">
        <span>
          {DECISION_TYPE_NAMES[decision.type] || decision.type}
          {decision.number ? ` ${decision.number}` : ''}
        </span>
        <span>{formatDate(decision.publishedOn)}</span>
      </span>
      <span className="t ar">{decision.title}</span>
      {decision.namesRead > 0 && <span className="n">{formatNumber(decision.namesRead)} names read</span>}
      <span className="thumbs">
        {pages.slice(0, THUMBNAILS_PER_CARD).map((page) => (
          <GazettePage key={page} decision={decision} page={page} className="pgc" />
        ))}
        {pages.length > THUMBNAILS_PER_CARD && (
          <span className="more">+{pages.length - THUMBNAILS_PER_CARD} pages</span>
        )}
        {pages.length === 0 && <span className="more">No scan held</span>}
      </span>
    </button>
  );
}
