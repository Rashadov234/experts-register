import { useEffect, useState } from 'react';
import { governorateSlot, normalizeArabic } from '../utils/format.js';

// From the site's root (BASE_URL is "/" unless vite.config.js sets `base`), so it loads on every page address.
const DATA_URL = `${import.meta.env.BASE_URL}data.json`;

/**
 * Counts shown while data.json is still loading, so the page doesn't jump.
 * Keep them roughly in line with the data; the live counts replace them once it loads.
 */
export const PLACEHOLDER_TOTALS = {
  names: 15738,
  rows: 26542,
  decisions: 372,
  events: 266,
  scans: 881,
  branches: 275,
  firstYear: 1945,
  lastYear: 2026,
};

/** The register's totals, or the placeholders while it loads. */
export function totalsOf(register) {
  return register ? register.totals : PLACEHOLDER_TOTALS;
}

/**
 * Turns one compact person row from data.json into a readable object.
 *
 * Row layout in data.json:
 *   [name, governorateIndex, branchIndex, statusFlags, printings, eventIndexes]
 *   printings: [[year, issue, page, decisionId], ...]
 */
function toPerson(row, index, governorates, branches) {
  const [name, governorateIndex, branchIndex, status, printings, eventIndexes] = row;
  const printedYears = [...new Set(printings.map(([year]) => year))].sort();

  return {
    index,
    name,
    governorate: governorates[governorateIndex],
    branch: branches[branchIndex],
    branchIndex,
    governorateIndex,
    governorateSlot: governorateSlot(governorates[governorateIndex]),
    status,
    printings: printings.map(([year, issue, page, decisionId]) => ({ year, issue, page, decisionId })),
    eventIndexes,
    searchKey: normalizeArabic(name),
    printedYears,
    firstYear: printedYears.length ? Math.min(...printedYears) : null,
    timesPrinted: printedYears.length,
  };
}

/**
 * Decision fields in data.json:
 *   did (id), date (issue date), dd (decision date, unused here), y (year), iss (issue), pg (first page),
 *   no (decision number), type, t (title), sup (supplement flag), n (names read),
 *   scans (pages we hold a scan of, worked out from data/scans/), missing (pages with no scan, unused here),
 *   link (optional: where the decision is online, instead of eljaride.org)
 */
function toDecision(raw) {
  return {
    id: String(raw.did),
    publishedOn: raw.date,
    year: raw.y,
    issue: raw.iss,
    page: raw.pg,
    number: raw.no,
    type: raw.type,
    title: raw.t,
    isSupplement: Boolean(raw.sup),
    namesRead: raw.n,
    scannedPages: raw.scans,
    link: raw.link ?? null,
  };
}

/**
 * Downloads data.json (showing progress in MB) and prepares it for the components.
 * Returns { status: 'loading' | 'ready' | 'error', loadedMegabytes, register }.
 */
export function useRegisterData() {
  const [state, setState] = useState({ status: 'loading', loadedMegabytes: 0, register: null });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(DATA_URL);
        const reader = response.body.getReader();
        const chunks = [];
        let receivedBytes = 0;

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          receivedBytes += value.length;
          if (!cancelled) {
            setState((s) => ({ ...s, loadedMegabytes: receivedBytes / 1e6 }));
          }
        }

        const text = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
        const raw = JSON.parse(text);
        if (!cancelled) setState({ status: 'ready', loadedMegabytes: receivedBytes / 1e6, register: prepare(raw) });
      } catch {
        if (!cancelled) setState((s) => ({ ...s, status: 'error' }));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

function prepare(raw) {
  const governorates = raw.G;
  const branches = raw.B;
  const people = raw.people.map((row, i) => toPerson(row, i, governorates, branches));
  const decisions = raw.decisions.map(toDecision);
  const decisionsById = new Map(decisions.map((d) => [d.id, d]));
  const decisionYears = decisions.map((d) => d.year);

  return {
    governorates,
    branches,
    people,
    events: raw.events,
    decisions,
    decisionsById,
    totals: {
      names: people.length,
      rows: people.reduce((sum, p) => sum + p.printings.length, 0),
      decisions: decisions.length,
      events: raw.events.length,
      scans: decisions.reduce((sum, d) => sum + d.scannedPages.length, 0),
      branches: new Set(people.map((p) => p.branch).filter(Boolean)).size,
      firstYear: Math.min(...decisionYears),
      lastYear: Math.max(...decisionYears),
    },
  };
}
