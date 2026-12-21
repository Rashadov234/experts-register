/** Small line icons: the four kinds of change (keyed by the Arabic kind in the data) and the three charts. */

const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
};

export const KIND_ICONS = {
  // Struck off: a line through text
  شطب: (
    <svg {...iconProps} strokeWidth="2.2">
      <path d="M4 12h16" />
      <path d="M7 7h10M7 17h6" opacity=".45" />
    </svg>
  ),
  // Transferred: two opposite arrows
  نقل: (
    <svg {...iconProps} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </svg>
  ),
  // Name corrected: a pencil
  تصحيح: (
    <svg {...iconProps} strokeWidth="2.2" strokeLinejoin="round">
      <path d="M4 20h4L19 9l-4-4L4 16z" />
    </svg>
  ),
  // Added: a plus
  إلحاق: (
    <svg {...iconProps} strokeWidth="2.4">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
};

/** Icons for the shortcuts under the hero, one per chart on the main page. */
export const CHART_ICONS = {
  // Names (the dot field): a cluster of dots
  names: (
    <svg {...iconProps} fill="currentColor" stroke="none">
      <circle cx="7" cy="8" r="2" />
      <circle cx="13" cy="6" r="2" />
      <circle cx="17" cy="12" r="2" />
      <circle cx="10" cy="13" r="2" />
      <circle cx="6" cy="17" r="2" />
      <circle cx="14" cy="18" r="2" />
    </svg>
  ),
  // Timeline: bars of different heights on a baseline
  timeline: (
    <svg {...iconProps} strokeWidth="2.4">
      <path d="M5 20v-6M10 20V8M15 20v-9M20 20V5" />
      <path d="M3 21h19" strokeWidth="1.6" opacity=".45" />
    </svg>
  ),
  // Branches (the mosaic): tiles of different sizes
  branches: (
    <svg {...iconProps} strokeWidth="2" strokeLinejoin="round">
      <rect x="3.5" y="3.5" width="10" height="10" rx="1.5" />
      <rect x="16" y="3.5" width="4.5" height="10" rx="1.5" />
      <rect x="3.5" y="16" width="7" height="4.5" rx="1.5" />
      <rect x="13" y="16" width="7.5" height="4.5" rx="1.5" />
    </svg>
  ),
};
