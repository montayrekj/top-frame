// One icon family: 24px grid, 1.75 stroke, round caps and joins.
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};

const make = (paths) =>
  function Icon({ size = 20, ...props }) {
    return (
      <svg {...base} width={size} height={size} {...props}>
        {paths}
      </svg>
    );
  };

export const IconPhotos = make(
  <>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m21 15-4.6-4.2a1.5 1.5 0 0 0-2.1.05L7 18.5" />
  </>
);
export const IconPlus = make(<path d="M12 5v14M5 12h14" />);
export const IconMinus = make(<path d="M5 12h14" />);
export const IconClose = make(<path d="M6 6l12 12M18 6 6 18" />);
export const IconCheck = make(<path d="m5 12.5 4.2 4.2L19 7" />);
export const IconCopy = make(
  <>
    <rect x="8" y="8" width="12" height="12" rx="2.5" />
    <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
  </>
);
export const IconShare = make(
  <>
    <path d="M12 15V4M8 7.5 12 3.5l4 4" />
    <path d="M7 10.5H6a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2h-1" />
  </>
);
export const IconDownload = make(
  <>
    <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
    <path d="M5 19.5h14" />
  </>
);
export const IconRefresh = make(
  <>
    <path d="M20 11.5A8 8 0 0 0 6.3 6.3L4 8.5" />
    <path d="M4 4v4.5h4.5" />
    <path d="M4 12.5a8 8 0 0 0 13.7 5.2l2.3-2.2" />
    <path d="M20 20v-4.5h-4.5" />
  </>
);
export const IconMusic = make(
  <>
    <path d="M9 18V6l11-2v12" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
  </>
);
export const IconArrowRight = make(<path d="M5 12h14M13 6l6 6-6 6" />);
export const IconChevronDown = make(<path d="m6 9 6 6 6-6" />);
export const IconExternal = make(
  <>
    <path d="M14 4h6v6M20 4l-9 9" />
    <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </>
);
export const IconSun = make(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </>
);
export const IconMoon = make(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />);
export const IconCrown = make(
  <>
    <path d="m3.5 8 4.5 4 4-6.5 4 6.5 4.5-4-1.8 10H5.3Z" />
  </>
);
export const IconSliders = make(
  <>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </>
);

// Vibe icons — same 1.75-stroke family.
export const IconSunset = make(
  <>
    <path d="M7 15a5 5 0 0 1 10 0" />
    <path d="M3 15h18M6 19h12M12 5v2.5M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6" />
  </>
);
export const IconPlane = make(<path d="M10.5 14 4 13l-1-2 7 .5 4-6.5h2l-2 7h5l1.5-2H22l-1 4 1 4h-1.5L19 16h-5l2 7h-2l-4-6.5Z" />);
export const IconNight = make(
  <>
    <path d="M18 14.5A7 7 0 1 1 9.5 6a5.5 5.5 0 0 0 8.5 8.5Z" />
    <path d="M17 3.5v3M15.5 5h3" />
  </>
);
export const IconFriends = make(
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <path d="M15.5 5.3a3 3 0 0 1 0 5.4M17.5 14.2A5.5 5.5 0 0 1 20.5 19" />
  </>
);
export const IconGlass = make(
  <>
    <path d="M7 4h10l-1 8a4 4 0 0 1-8 0Z" />
    <path d="M12 16v4M8.5 20h7M7.6 8h8.8" />
  </>
);
export const IconWave = make(
  <>
    <path d="M3 9c2 0 2-1.5 4.5-1.5S10 9 12 9s2.5-1.5 4.5-1.5S19 9 21 9" />
    <path d="M3 14c2 0 2-1.5 4.5-1.5S10 14 12 14s2.5-1.5 4.5-1.5S19 14 21 14" />
    <path d="M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19" />
  </>
);
export const IconMug = make(
  <>
    <path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z" />
    <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1.5 1.5 1.5 1.5 3M12.5 3.5c0 1.5 1.5 1.5 1.5 3" />
  </>
);
export const IconMountain = make(
  <>
    <path d="m3 19 6.5-11 4 6.5 2-3L21 19Z" />
    <path d="m7.8 11 1.7 1.5 1.6-1.4" />
  </>
);
export const IconCircleDot = make(
  <>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="1.5" />
  </>
);
export const IconDumbbell = make(
  <>
    <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
  </>
);
export const IconPencil = make(
  <>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z" />
    <path d="m13.5 6.5 4 4" />
  </>
);
export const IconLayers = make(
  <>
    <path d="m12 4 9 5-9 5-9-5Z" />
    <path d="m3 14 9 5 9-5" />
  </>
);
export const IconBlur = make(
  <>
    <path d="M4 8h11M6 12h14M4 16h11" />
  </>
);
export const IconLock = make(
  <>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </>
);
export const IconExpand = make(<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />);
