/**
 * The site's two languages. The language is the first part of every address: /en/find, /ar/find.
 *
 * Interface text lives in en.json and ar.json (same keys in both). A text can use {placeholders};
 * {count} and {total} are shown with thousands separators. A text that depends on a number is an object
 * of plural forms ("one", "other", and in Arabic also "zero", "two", "few", "many"), picked by {count}.
 * A key missing from ar.json falls back to en.json.
 *
 * The register's own values (governorates, branches, decision types) are Arabic, as printed:
 * Arabic pages show them as they are, English pages translate them with data/labels.json.
 */
import { createContext, useContext } from 'react';
import {
  BRANCH_NAMES,
  DECISION_TYPE_NAMES,
  EVENT_KINDS,
  GOVERNORATE_NAMES,
} from '../constants/labels.js';
import ar from './ar.json';
import en from './en.json';

export const LANGUAGES = {
  en: { dir: 'ltr', name: 'English', strings: en },
  ar: { dir: 'rtl', name: 'العربية', strings: ar },
};
export const DEFAULT_LANGUAGE = 'en';

export function isLanguage(code) {
  return Object.hasOwn(LANGUAGES, code);
}

/** "/en/find" -> "/find"; "/en" -> "/". The address without its language. */
export function pathWithoutLanguage(pathname) {
  return pathname.replace(/^\/[^/]*/, '') || '/';
}

function lookup(strings, key) {
  return key.split('.').reduce((node, part) => node?.[part], strings);
}

const cache = {};

/** Everything a component needs to show text in one language. Made once per language. */
export function getI18n(lang) {
  if (cache[lang]) return cache[lang];
  const { dir, strings } = LANGUAGES[lang];
  const pluralRules = new Intl.PluralRules(lang);
  const isArabic = lang === 'ar';

  const formatNumber = (value) => Number(value).toLocaleString('en');

  /** Text for `key`, with {placeholders} filled from `vars`. */
  function t(key, vars = {}) {
    let text = lookup(strings, key) ?? lookup(en, key);
    if (text == null) return key;
    if (typeof text === 'object') text = text[pluralRules.select(vars.count ?? 0)] ?? text.other;
    return text.replace(/\{(\w+)\}/g, (match, name) => {
      if (!(name in vars)) return match;
      return name === 'count' || name === 'total' ? formatNumber(vars[name]) : vars[name];
    });
  }

  /** "2010-10-21" -> "21 Oct 2010" / "21 تشرين الأول 2010". Anything else is returned as is (or "—"). */
  function formatDate(isoDate) {
    const match = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return isoDate || '—';
    const [, year, month, day] = match;
    return `${Number(day)} ${strings.months[Number(month) - 1]} ${year}`;
  }

  /** A governorate (Arabic, as printed) in this language. "" means not stated. */
  function governorateName(arabicName) {
    if (!arabicName) return t('common.notStated');
    return isArabic ? arabicName : GOVERNORATE_NAMES[arabicName] || arabicName;
  }

  /** A branch (Arabic, as printed) in this language; English pages keep the Arabic when there is no translation. */
  function branchName(arabicName) {
    if (!arabicName) return t('common.branchNotStated');
    return isArabic ? arabicName : BRANCH_NAMES[arabicName] || arabicName;
  }

  /** True when branchName() shows a translation, so the Arabic original can be shown beside it. */
  function isBranchTranslated(arabicName) {
    return !isArabic && Boolean(arabicName && BRANCH_NAMES[arabicName]);
  }

  /** A decision type (Arabic, as printed) in this language. */
  function decisionTypeName(arabicType) {
    return isArabic ? arabicType : DECISION_TYPE_NAMES[arabicType] || arabicType;
  }

  /** An event kind's colours (from labels.json) with its label and description in this language. */
  function eventKind(kind) {
    const translated = isArabic ? strings.eventKinds?.[kind] : null;
    return { ...EVENT_KINDS[kind], ...translated };
  }

  /** "/find" -> "/en/find"; "/" -> "/en/". */
  function path(to) {
    return `/${lang}${to === '/' ? '/' : to}`;
  }

  // Arrows that point "back" and "forward" in this language's reading direction.
  const arrows = isArabic
    ? { back: '→', forward: '←', previous: '›', next: '‹' }
    : { back: '←', forward: '→', previous: '‹', next: '›' };

  cache[lang] = {
    lang,
    dir,
    t,
    formatNumber,
    formatDate,
    governorateName,
    branchName,
    isBranchTranslated,
    decisionTypeName,
    eventKind,
    path,
    arrows,
  };
  return cache[lang];
}

export const I18nContext = createContext(getI18n(DEFAULT_LANGUAGE));

/** The current language's text and formatters: const { t, formatDate } = useI18n(); */
export function useI18n() {
  return useContext(I18nContext);
}
