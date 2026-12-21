import { GOVERNORATE_ORDER, STATUS_STRUCK_OFF, STATUS_TRANSFERRED } from '../../constants/labels.js';

/**
 * The five ways the dot field can be grouped. Their texts are under "crowd" in src/i18n/*.json.
 *
 * buildGrouping(mode, register, i18n) returns:
 *   groups:      [{ label, finderFilter }]  – one cluster per group
 *   groupOf(p):  index of the group a person belongs to
 *   finding(c):  the one-line takeaway, given the count per group
 *
 * finderFilter is what clicking the cluster sends to "Find a name":
 *   { governorateIndex } | { branchIndex } | { custom: { label(i18n), test(person) } }
 * A custom filter's label is a function of the language, so it follows a language switch.
 */

export const GROUPING_MODES = ['governorate', 'branch', 'firstYear', 'timesPrinted', 'status'];

const TOP_BRANCH_COUNT = 7;

/** Index into crowd.firstYearBands. */
function firstYearBand(firstYear) {
  if (firstYear == null) return 6;
  if (firstYear < 1990) return 0;
  if (firstYear <= 1994) return 1;
  if (firstYear <= 2003) return 2;
  if (firstYear <= 2013) return 3;
  if (firstYear <= 2019) return 4;
  return 5;
}

/** Index into crowd.statusBands. */
function statusBand(person) {
  if (person.status & STATUS_STRUCK_OFF) return 1;
  if (person.status & STATUS_TRANSFERRED) return 2;
  return 0;
}

const percent = (part, total) => Math.round((part / total) * 100);

/** A grouping by bands (texts in the list `bandsKey`), whose clusters filter the finder with a custom test. */
function bandGrouping(i18n, bandsKey, bandCount, groupOf, finding) {
  return {
    groups: Array.from({ length: bandCount }, (_, i) => {
      const label = (language) => language.t(`${bandsKey}.${i}`);
      return {
        label: label(i18n),
        finderFilter: { custom: { label, test: (person) => groupOf(person) === i } },
      };
    }),
    groupOf,
    finding,
  };
}

export function buildGrouping(mode, register, i18n) {
  const { t, formatNumber, governorateName, branchName } = i18n;
  const { people, governorates, branches } = register;
  const total = people.length;

  if (mode === 'governorate') {
    return {
      groups: GOVERNORATE_ORDER.map((name) => ({
        label: governorateName(name),
        finderFilter: { governorateIndex: governorates.indexOf(name) },
      })),
      groupOf: (person) => person.governorateSlot,
      finding: (c) =>
        t('crowd.findings.governorate', {
          percent: percent(c[0] + c[1], total),
          mountLebanon: formatNumber(c[0]),
          beirut: formatNumber(c[1]),
          nabatieh: formatNumber(c[5]),
          notStated: formatNumber(c[6]),
        }),
    };
  }

  if (mode === 'branch') {
    const countByBranch = {};
    people.forEach((p) => {
      countByBranch[p.branchIndex] = (countByBranch[p.branchIndex] || 0) + 1;
    });
    const topBranches = Object.entries(countByBranch)
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_BRANCH_COUNT)
      .map(([branchIndex]) => Number(branchIndex));
    const otherCount = Object.keys(countByBranch).length - TOP_BRANCH_COUNT;
    const otherLabel = (language) => language.t('crowd.otherBranches', { count: otherCount });

    return {
      groups: [
        ...topBranches.map((branchIndex) => ({
          label: branchName(branches[branchIndex]),
          finderFilter: { branchIndex },
        })),
        {
          label: otherLabel(i18n),
          finderFilter: { custom: { label: otherLabel, test: (p) => !topBranches.includes(p.branchIndex) } },
        },
      ],
      groupOf: (person) => {
        const i = topBranches.indexOf(person.branchIndex);
        return i < 0 ? TOP_BRANCH_COUNT : i;
      },
      finding: (c) =>
        t('crowd.findings.branch', {
          accounting: formatNumber(c[0]),
          percent: percent(c[0], total),
          topFourPercent: percent(c[0] + c[1] + c[2] + c[3], total),
        }),
    };
  }

  if (mode === 'firstYear') {
    return bandGrouping(
      i18n,
      'crowd.firstYearBands',
      7,
      (person) => firstYearBand(person.firstYear),
      (c) => t('crowd.findings.firstYear', { reprints: formatNumber(c[3]), recent: formatNumber(c[5]) }),
    );
  }

  if (mode === 'timesPrinted') {
    return bandGrouping(
      i18n,
      'crowd.timesPrintedBands',
      4,
      (person) => Math.min(3, Math.max(0, person.timesPrinted - 1)),
      (c) =>
        t('crowd.findings.timesPrinted', { once: formatNumber(c[0]), threeOrMore: formatNumber(c[2] + c[3]) }),
    );
  }

  return bandGrouping(i18n, 'crowd.statusBands', 3, statusBand, (c) =>
    t('crowd.findings.status', {
      struckOff: formatNumber(c[1]),
      transferred: formatNumber(c[2]),
      unchanged: formatNumber(c[0]),
    }),
  );
}
