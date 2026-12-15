/**
 * English labels for the Arabic values stored in the register data.
 * The data keeps everything exactly as the Official Gazette printed it (in Arabic);
 * these maps are only used for display. Edit them in data/labels.json.
 */
import labels from '../../data/labels.json';

/** Governorate (Arabic) -> English name. An empty string means "not stated" in the source. */
export const GOVERNORATE_NAMES = labels.governorates;

/**
 * Fixed display order for governorates (largest first).
 * The position in this array is also the colour slot: governorate i uses CSS variable --g{i}.
 */
export const GOVERNORATE_ORDER = labels.governorateOrder;

/** Branch of expertise (Arabic) -> English. Less common branches are shown in Arabic only. */
export const BRANCH_NAMES = labels.branches;

/** Decision type (Arabic) -> English. */
export const DECISION_TYPE_NAMES = labels.decisionTypes;

/**
 * Kinds of change made to the register after publication, keyed by the Arabic value in the data:
 * { label, badgeClass, color, softColor, description }.
 */
export const EVENT_KINDS = labels.eventKinds;

/** Display order of the event kinds. */
export const EVENT_KIND_ORDER = labels.eventKindOrder;

/** Person status bit flags, as stored in the compact data (people[i][3]); worked out by scripts/build-data.mjs. */
export const STATUS_STRUCK_OFF = 1;
export const STATUS_TRANSFERRED = 2;
