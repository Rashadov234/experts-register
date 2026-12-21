import { GOVERNORATE_ORDER } from '../constants/labels.js';

/*
 * Helpers that are the same in every language.
 * Text, dates and the names of governorates, branches and decision types depend on the language:
 * they come from useI18n() (src/i18n/i18n.js).
 */

/** 12345 -> "12,345" */
export function formatNumber(value) {
  return Number(value).toLocaleString('en');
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

/** CSS colour for a governorate colour slot (see GOVERNORATE_ORDER). */
export function governorateColor(slot) {
  return `var(--g${slot})`;
}

/** Colour slot (0–6) for an Arabic governorate name. */
export function governorateSlot(arabicName) {
  return GOVERNORATE_ORDER.indexOf(arabicName);
}

/** True when the visitor asked the operating system for reduced motion. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
