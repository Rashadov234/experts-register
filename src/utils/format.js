import { BRANCH_NAMES, GOVERNORATE_NAMES, GOVERNORATE_ORDER } from '../constants/labels.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 12345 -> "12,345" */
export function formatNumber(value) {
  return Number(value).toLocaleString('en');
}

/** "2010-10-21" -> "21 Oct 2010". Anything that is not an ISO date is returned as is (or "—"). */
export function formatDate(isoDate) {
  const match = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate || '—';
  const [, year, month, day] = match;
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/**
 * Normalises an Arabic name for matching, the same way Gherbal's own search does:
 * removes diacritics and tatweel, folds alef / hamza / taa marbuta / yaa variants,
 * and collapses whitespace.
 */
export function normalizeArabic(text) {
  return String(text || '')
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Arabic governorate -> English (falls back to the Arabic, then to "—"). */
export function governorateName(arabicName) {
  return GOVERNORATE_NAMES[arabicName] || arabicName || '—';
}

/** Arabic branch -> English, or "" when we have no translation. */
export function branchEnglishName(arabicName) {
  if (arabicName === '') return 'Branch not stated';
  return BRANCH_NAMES[arabicName] || '';
}

/** Best label for a branch: English when known, otherwise the Arabic. */
export function branchLabel(arabicName) {
  return branchEnglishName(arabicName) || arabicName || '—';
}

/** CSS colour for a governorate colour slot (see GOVERNORATE_ORDER). */
export function governorateColor(slot) {
  return `var(--g${slot})`;
}

/** Colour slot (0–6) for an Arabic governorate name. */
export function governorateSlot(arabicName) {
  return GOVERNORATE_ORDER.indexOf(arabicName);
}

/** "1 decision" / "3 decisions" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** True when the visitor asked the operating system for reduced motion. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
