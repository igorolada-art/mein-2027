// Eigene, schlichte Linien-Icons.
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 22): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const IconToday = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4M9 14.5l2 2 4-4" />
  </svg>
);
export const IconGoals = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="0.8" fill="currentColor" />
  </svg>
);
export const IconYear = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M3 17h18M7 17a5 5 0 0 1 10 0" />
    <path d="M4 17a8 8 0 0 1 16 0" opacity=".45" />
    <path d="M9 20.5h6" opacity=".5" />
  </svg>
);
export const IconProgress = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 19.5h16" />
    <path d="M5 15l4-4 3.5 2.5L19 7" />
    <circle cx="19" cy="7" r="1" fill="currentColor" />
  </svg>
);
export const IconMore = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="5.5" cy="12" r="1.3" fill="currentColor" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    <circle cx="18.5" cy="12" r="1.3" fill="currentColor" />
  </svg>
);
export const IconBack = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IconNext = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);
export const IconPlus = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconCheck = ({ size = 16, ...p }: P) => (
  <svg {...base(size)} strokeWidth={2.4} {...p}>
    <path d="M5 12.5l4.2 4.2L19 7" />
  </svg>
);
export const IconEdit = ({ size = 18, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
  </svg>
);
export const IconTrash = ({ size = 18, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12.5h10L18 7M9 7V4.5h6V7" />
  </svg>
);
export const IconCamera = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
    <circle cx="12" cy="13.5" r="3.5" />
  </svg>
);
export const IconImage = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" />
  </svg>
);
export const IconReview = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 12a8 8 0 1 0 2.6-5.9" />
    <path d="M4 4.5V8h3.5M12 8v4.5l3 2" />
  </svg>
);
export const IconSpark = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />
  </svg>
);
export const IconSave = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />
  </svg>
);
export const IconUpload = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19.5h14" />
  </svg>
);
export const IconSettings = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
);
export const IconPalette = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.3-1.6-1.3-2.8 0-1 .8-1.6 1.8-1.6h2.2a4 4 0 0 0 4-4c0-3.8-3.8-6.9-8.5-6.9z" />
    <circle cx="7.8" cy="11" r="1" fill="currentColor" />
    <circle cx="10.5" cy="7.5" r="1" fill="currentColor" />
    <circle cx="15" cy="8" r="1" fill="currentColor" />
  </svg>
);
export const IconCalendar = ({ size = 20, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" />
  </svg>
);
export const IconCopy = ({ size = 18, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="8" y="8" width="12" height="12" rx="2.5" />
    <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
  </svg>
);
export const IconFlame = ({ size = 14, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 3-5 3.5-8.4 2.4 1.5 3.3 3.5 3.3 5 1-.6 1.7-1.7 1.8-3 1.9 1.6 3.4 3.8 3.4 6.4 0 3.2-2.4 5.6-6 5.6z" />
  </svg>
);
