/** Small line icons for the four kinds of change, keyed by the Arabic kind in the data. */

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
