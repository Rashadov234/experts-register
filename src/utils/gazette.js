/**
 * Helpers for the scanned Official Gazette pages.
 *
 * The 910 scans are packed into tall "sprite" images in /public/sp (up to 12 pages
 * stacked vertically per file, every page 910×1287 px). data.json has a `sprites`
 * index that maps "<decisionId>-<page>" to [spriteFile, slotInSprite, pagesInSprite].
 */

/** Link to the full issue on eljaride.org (Gherbal's Official Gazette site). */
export function eljarideIssueUrl(year, issue) {
  return `https://eljaride.org/en/issues#y=${encodeURIComponent(year)}&i=${encodeURIComponent(issue)}`;
}

/**
 * Returns the inline style that shows one Gazette page cut out of its sprite,
 * or null when we hold no scan for that page.
 */
export function gazettePageStyle(spriteIndex, decisionId, page) {
  const entry = spriteIndex[`${decisionId}-${page}`];
  if (!entry) return null;

  const [spriteFile, slot, pagesInSprite] = entry;
  const offsetPercent = pagesInSprite > 1 ? (slot / (pagesInSprite - 1)) * 100 : 0;

  return {
    backgroundImage: `url(sp/${spriteFile}.jpg)`,
    backgroundPosition: `0 ${offsetPercent}%`,
    backgroundSize: `100% ${pagesInSprite * 100}%`,
  };
}
