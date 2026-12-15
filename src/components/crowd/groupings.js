import { GOVERNORATE_ORDER, STATUS_STRUCK_OFF, STATUS_TRANSFERRED } from '../../constants/labels.js';
import { branchLabel, formatNumber, governorateName } from '../../utils/format.js';

/**
 * The five ways the dot field can be grouped.
 *
 * Each grouping returns:
 *   groups:      [{ label, finderFilter }]  – one cluster per group
 *   groupOf(p):  index of the group a person belongs to
 *   finding(c):  the one-line takeaway, given the count per group
 *
 * finderFilter is what clicking the cluster sends to "Find a name":
 *   { governorateIndex } | { branchIndex } | { custom: { label, test(person) } }
 */

export const GROUPING_BUTTONS = [
  { mode: 'governorate', label: 'By governorate' },
  { mode: 'branch', label: 'By branch' },
  { mode: 'firstYear', label: 'By first year printed' },
  { mode: 'timesPrinted', label: 'By times printed' },
  { mode: 'status', label: 'By what happened' },
];

const FIRST_YEAR_BANDS = [
  'Before 1990',
  '1991–1994',
  '1998–2003',
  '2009–2013',
  '2015–2019',
  '2023–2026',
  'Only in amendments',
];
const TIMES_PRINTED_BANDS = ['Printed once', 'Twice', '3 times', '4 or more'];
const STATUS_BANDS = ['No change recorded', 'Struck off', 'Transferred'];
const TOP_BRANCH_COUNT = 7;

function firstYearBand(firstYear) {
  if (firstYear == null) return 6;
  if (firstYear < 1990) return 0;
  if (firstYear <= 1994) return 1;
  if (firstYear <= 2003) return 2;
  if (firstYear <= 2013) return 3;
  if (firstYear <= 2019) return 4;
  return 5;
}

function statusBand(person) {
  if (person.status & STATUS_STRUCK_OFF) return 1;
  if (person.status & STATUS_TRANSFERRED) return 2;
  return 0;
}

const percent = (part, total) => Math.round((part / total) * 100);

/** Builds a grouping whose clusters filter the finder with a custom test. */
function customGrouping(labels, groupOf, finding) {
  return {
    groups: labels.map((label, i) => ({
      label,
      finderFilter: { custom: { label, test: (person) => groupOf(person) === i } },
    })),
    groupOf,
    finding,
  };
}

export function buildGrouping(mode, register) {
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
        `Mount Lebanon and Beirut hold ${percent(c[0] + c[1], total)}% of all names: ${formatNumber(c[0])} and ${formatNumber(c[1])}. Nabatieh has ${formatNumber(c[5])}. ${formatNumber(c[6])} names come only from amendments that don't state a governorate.`,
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
    const otherLabel = `${Object.keys(countByBranch).length - TOP_BRANCH_COUNT} other branches`;

    return {
      groups: [
        ...topBranches.map((branchIndex) => ({
          label: branchLabel(branches[branchIndex]),
          finderFilter: { branchIndex },
        })),
        {
          label: otherLabel,
          finderFilter: { custom: { label: otherLabel, test: (p) => !topBranches.includes(p.branchIndex) } },
        },
      ],
      groupOf: (person) => {
        const i = topBranches.indexOf(person.branchIndex);
        return i < 0 ? TOP_BRANCH_COUNT : i;
      },
      finding: (c) =>
        `Accounting alone holds ${formatNumber(c[0])} names, ${percent(c[0], total)}%. The four largest branches together hold ${percent(c[0] + c[1] + c[2] + c[3], total)}%.`,
    };
  }

  if (mode === 'firstYear') {
    return customGrouping(
      FIRST_YEAR_BANDS,
      (person) => firstYearBand(person.firstYear),
      (c) =>
        `${formatNumber(c[3])} names were first printed in 2009–2013, mostly in the complete reprints of 2010 and 2011. Only ${formatNumber(c[5])} names are new since 2023.`,
    );
  }

  if (mode === 'timesPrinted') {
    return customGrouping(
      TIMES_PRINTED_BANDS,
      (person) => Math.min(3, Math.max(0, person.timesPrinted - 1)),
      (c) =>
        `${formatNumber(c[0])} names were printed in only one year. ${formatNumber(c[2] + c[3])} appear in three or more years' Gazettes, re-confirmed with each reprint.`,
    );
  }

  return customGrouping(
    STATUS_BANDS,
    statusBand,
    (c) =>
      `${formatNumber(c[1])} people have a strike-off recorded and ${formatNumber(c[2])} a transfer. For ${formatNumber(c[0])} names, nothing has been published since they were printed.`,
  );
}
