/**
 * Packs the readable files in data/ into the compact public/data.json the site loads,
 * and turns the scans in data/scans/ into page images in public/scans/ (see build-scans.mjs).
 * Runs automatically before `npm run dev` and `npm run build`; run it by hand with `npm run data`.
 *
 * It checks the data first and stops with a list of problems if anything is inconsistent.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePages, scanSources, writeScans } from './build-scans.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, 'data');
const outFile = join(root, 'public', 'data.json');

/** Event kinds that set a person's status flags (must match STATUS_* in src/constants/labels.js). */
const STATUS_BY_EVENT_KIND = { شطب: 1, نقل: 2 };

function load(file) {
  try {
    return JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
  } catch (error) {
    console.error(`Could not read data/${file}: ${error.message}`);
    process.exit(1);
  }
}

const people = load('people.json');
const decisions = load('decisions.json');
const events = load('events.json');
const meta = load('meta.json');

const problems = [];
const problem = (message) => problems.push(message);
const isMissing = (value) => value === undefined || value === null || value === '';

// Decisions
const decisionIds = new Set();
decisions.forEach((d, i) => {
  const where = `decisions.json #${i + 1} (id ${d.id ?? '?'})`;
  for (const field of ['id', 'publishedOn', 'year', 'issue', 'type', 'title']) {
    if (isMissing(d[field])) problem(`${where}: missing "${field}"`);
  }
  if (!isMissing(d.link) && !/^https?:\/\//.test(d.link)) problem(`${where}: "link" must start with http:// or https://`);
  const id = String(d.id);
  if (decisionIds.has(id)) problem(`${where}: id ${id} is used by more than one decision`);
  decisionIds.add(id);
});

// Scans: which pages each decision has comes from the files in data/scans/.
const sources = scanSources(join(dataDir, 'scans'), decisionIds);
problems.push(...sources.problems);
const scannedPages = await resolvePages(sources.pagesByDecision, problems);

// Events
const eventsById = new Map();
events.forEach((e, i) => {
  const where = `events.json #${i + 1} (id ${e.id ?? '?'})`;
  if (!Number.isInteger(e.id)) problem(`${where}: "id" must be a whole number`);
  else if (eventsById.has(e.id)) problem(`${where}: id ${e.id} is used by more than one event`);
  else eventsById.set(e.id, e);
  for (const field of ['kind', 'name']) {
    if (isMissing(e[field])) problem(`${where}: missing "${field}"`);
  }
  if (!isMissing(e.did) && !decisionIds.has(String(e.did))) problem(`${where}: decision ${e.did} not in decisions.json`);
});

// People
const personKeys = new Set();
people.forEach((p, i) => {
  const where = `people.json #${i + 1} (${p.name ?? '?'})`;
  if (isMissing(p.name)) problem(`${where}: missing "name"`);
  if (typeof p.governorate !== 'string') problem(`${where}: "governorate" must be text (use "" if not stated)`);
  if (typeof p.branch !== 'string') problem(`${where}: "branch" must be text (use "" if not stated)`);
  if (!Array.isArray(p.printings)) problem(`${where}: "printings" must be a list`);
  if (!Array.isArray(p.events)) problem(`${where}: "events" must be a list (use [] for none)`);

  const key = `${p.name}|${p.governorate}|${p.branch}`;
  if (personKeys.has(key)) problem(`${where}: same name, governorate and branch as another person`);
  personKeys.add(key);

  (p.printings ?? []).forEach((pr, j) => {
    for (const field of ['year', 'issue', 'page', 'decision']) {
      if (isMissing(pr[field])) problem(`${where}, printing ${j + 1}: missing "${field}"`);
    }
    if (!isMissing(pr.decision) && !decisionIds.has(String(pr.decision))) {
      problem(`${where}, printing ${j + 1}: decision ${pr.decision} not in decisions.json`);
    }
  });
  for (const id of p.events ?? []) {
    if (!eventsById.has(id)) problem(`${where}: event ${id} not in events.json`);
  }
});

if (problems.length) {
  console.error(`data/ has ${problems.length} problem(s); public/data.json was not written:\n`);
  for (const message of problems.slice(0, 50)) console.error(`  - ${message}`);
  if (problems.length > 50) console.error(`  ...and ${problems.length - 50} more`);
  process.exit(1);
}

// Pack. Events are stored by position in the compact file, so map ids to positions.
const eventPosition = new Map(events.map((e, i) => [e.id, i]));
const indexer = () => {
  const list = [];
  const index = new Map();
  return {
    list,
    of(value) {
      if (!index.has(value)) index.set(value, list.push(value) - 1);
      return index.get(value);
    },
  };
};
const G = indexer();
const B = indexer();

const packedPeople = people.map((p) => {
  const status = p.events.reduce((flags, id) => flags | (STATUS_BY_EVENT_KIND[eventsById.get(id).kind] ?? 0), 0);
  return [
    p.name,
    G.of(p.governorate),
    B.of(p.branch),
    status,
    p.printings.map((pr) => [pr.year, String(pr.issue), pr.page, String(pr.decision)]),
    p.events.map((id) => eventPosition.get(id)),
  ];
});

const packedDecisions = decisions.map((d) => ({
  did: String(d.id),
  date: d.publishedOn,
  dd: d.decidedOn ?? null,
  y: d.year,
  iss: String(d.issue),
  pg: d.page,
  no: d.number ?? null,
  type: d.type,
  t: d.title,
  sup: d.supplement ? 1 : 0,
  n: d.namesRead ?? 0,
  scans: [...(scannedPages.get(String(d.id))?.keys() ?? [])],
  missing: d.missingPages ?? [],
  ...(isMissing(d.link) ? {} : { link: d.link }),
}));

const packedEvents = events.map(({ id, ...event }) => event);

const out = {
  G: G.list,
  B: B.list,
  people: packedPeople,
  events: packedEvents,
  decisions: packedDecisions,
  snapshot: meta.snapshot,
};

writeFileSync(outFile, JSON.stringify(out));
const pageCount = packedDecisions.reduce((sum, d) => sum + d.scans.length, 0);
console.log(
  `public/data.json: ${people.length} people, ${decisions.length} decisions, ${events.length} events, ` +
    `${B.list.length} branches, ${pageCount} scanned pages.`,
);

const { made, removed } = await writeScans(scannedPages, join(root, 'public', 'scans'));
console.log(`public/scans: ${made} page(s) updated, ${removed} removed.`);
