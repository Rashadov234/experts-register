/**
 * Helpers for the scanned Official Gazette pages and the links to each decision's source.
 *
 * Every scanned page is its own image, made by `npm run data` from data/scans/:
 *   scans/<decisionId>/<page>.jpg     the page
 *   scans/<decisionId>/<page>.t.jpg   its thumbnail
 * A decision's `scannedPages` lists the pages that exist.
 */

/** Link to the full issue on eljaride.org (Gherbal's Official Gazette site). */
export function eljarideIssueUrl(year, issue) {
  return `https://eljaride.org/en/issues#y=${encodeURIComponent(year)}&i=${encodeURIComponent(issue)}`;
}

/** Where a decision's source lives online: its own `link` from decisions.json, else the issue on eljaride.org. */
export function decisionSourceUrl(decision) {
  return decision.link || eljarideIssueUrl(decision.year, decision.issue);
}

/** Text for a link to decisionSourceUrl(). */
export function decisionSourceLabel(decision) {
  return decision.link ? 'Open the source' : 'Open the issue on eljaride.org';
}

/** URL of one scanned page, or of its thumbnail, from the site's root so it works on every page address. */
export function gazettePageUrl(decisionId, page, { thumbnail = false } = {}) {
  return `${import.meta.env.BASE_URL}scans/${decisionId}/${page}${thumbnail ? '.t' : ''}.jpg`;
}
