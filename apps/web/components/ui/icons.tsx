import { SVGProps } from "react";

/*
 * Duotone icons: a filled shape at low opacity plus a stroked outline.
 * Each one depicts its label's meaning, never decoration.
 */

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

const fill = { fill: "currentColor", opacity: 0.18, stroke: "none" };

export function PenIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 20l3.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" {...fill} />
      <path d="M4 20l3.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
      <path d="M13.5 7.5l3 3" />
    </svg>
  );
}

export function RectIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" {...fill} />
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
    </svg>
  );
}

export function CircleIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <ellipse cx="12" cy="12" rx="8.5" ry="6.5" {...fill} />
      <ellipse cx="12" cy="12" rx="8.5" ry="6.5" />
    </svg>
  );
}

export function LineIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 19L19 5" strokeWidth="2.4" opacity="0.25" />
      <path d="M5 19L19 5" />
      <circle cx="5" cy="19" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19" cy="5" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArrowIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 19L19 5" strokeWidth="2.4" opacity="0.25" />
      <path d="M5 19L19 5" />
      <path d="M19 5l-6.5 1.5M19 5l-1.5 6.5" strokeWidth="2" />
    </svg>
  );
}

export function EraserIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M8.5 19.5 4 15a1.8 1.8 0 0 1 0-2.5l7-7a1.8 1.8 0 0 1 2.5 0l4.5 4.5a1.8 1.8 0 0 1 0 2.5l-6 6H8.5Z" {...fill} />
      <path d="M8.5 19.5 4 15a1.8 1.8 0 0 1 0-2.5l7-7a1.8 1.8 0 0 1 2.5 0l4.5 4.5a1.8 1.8 0 0 1 0 2.5l-6 6H8.5Z" />
      <path d="M9 19.5h11" />
    </svg>
  );
}

export function TextIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 6.5h14M12 6.5v11" strokeWidth="2" />
      <path d="M9 17.5h6" />
    </svg>
  );
}

export function HandIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path
        d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1.2a5 5 0 0 1-3.9-1.9l-3-3.8a1.6 1.6 0 0 1 2.4-2.1L9 14.5V8a1.5 1.5 0 0 0-3 0"
        {...fill}
      />
      <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-1.2a5 5 0 0 1-3.9-1.9l-3-3.8a1.6 1.6 0 0 1 2.4-2.1L9 14.5V8a1.5 1.5 0 0 0-3 0" />
    </svg>
  );
}

export function SelectIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 3.5l12 8.5-5.2 1.2L10.5 19 6 3.5Z" {...fill} />
      <path d="M6 3.5l12 8.5-5.2 1.2L10.5 19 6 3.5Z" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 5v14M5 12h14" strokeWidth="1.8" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" strokeWidth="1.8" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="8" r="3.2" {...fill} />
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.6M17.5 19a5.5 5.5 0 0 0-2-4.2" />
    </svg>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M10 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1" />
      <path d="M14 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 12.5l4.5 4.5L19 7" strokeWidth="2" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" {...fill} />
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 6.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5" />
    </svg>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M15 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3" />
      <path d="M10 8l-4 4 4 4M6 12h9" />
    </svg>
  );
}

export function SpinnerIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" strokeWidth="2" />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="4" {...fill} />
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path
        d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"
        {...fill}
      />
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" strokeWidth="1.8" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 6l12 12M18 6L6 18" strokeWidth="1.8" />
    </svg>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <rect x="2.5" y="6.5" width="19" height="11" rx="2" {...fill} />
      <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
      <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.5h.01M18 10h.01M8 14h8" />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 7h14l-1 12a2 2 0 0 1-2 1.8H8A2 2 0 0 1 6 19L5 7Z" {...fill} />
      <path d="M5 7h14l-1 12a2 2 0 0 1-2 1.8H8A2 2 0 0 1 6 19L5 7Z" />
      <path d="M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" />
      <path d="M10.5 11v5.5M13.5 11v5.5" />
    </svg>
  );
}

export function PencilLineIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 20l3.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" {...fill} />
      <path d="M4 20l3.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
      <path d="M13.5 7.5l3 3" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z" {...fill} />
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z" />
      <path d="M9.5 20.5v-6h5v6" />
    </svg>
  );
}

/* ---- Shape panel icons ---- */

/** A straight line, for the solid stroke style. */
export function StrokeSolidIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 12h16" strokeWidth="2" />
    </svg>
  );
}

/** A broken line, for the dashed stroke style. */
export function StrokeDashedIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M4 12h4M10 12h4M16 12h4" strokeWidth="2" />
    </svg>
  );
}

/** A dotted line, for the dotted stroke style. */
export function StrokeDottedIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M5 12h.01M9.5 12h.01M14 12h.01M18.5 12h.01" strokeWidth="2.4" />
    </svg>
  );
}

/** A wobbling line, for the hand-drawn sloppiness presets. */
export function SloppyIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3.5 14.5c2-4 4-4 6 0s4 4 6 0 3-3 5-1.5" />
    </svg>
  );
}

/** A calm line, for the architect sloppiness preset. */
export function CalmIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3.5 13.5c2.5-1.5 5-1.5 8.5 0s6 1.5 8.5 0" />
    </svg>
  );
}

/** A wilder wobble, for the cartoonist sloppiness preset. */
export function WildIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M3.5 15c1.5-5 3-5 4.5 0s3 5 4.5 0 3-5 4.5 0 2.5 3 3.5 1" />
    </svg>
  );
}

/** A sharp corner, for the sharp edges preset. */
export function SharpCornersIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 19V6h13" strokeWidth="1.8" />
    </svg>
  );
}

/** A rounded corner, for the round edges preset. */
export function RoundCornersIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M6 19V12a6 6 0 0 1 6-6h7" strokeWidth="1.8" />
    </svg>
  );
}

/** An arrow pointing down onto a line, for send backward. */
export function SendBackwardIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 4v11M8 11l4 4 4-4" strokeWidth="1.8" />
      <path d="M4.5 19.5h15" strokeWidth="1.8" />
    </svg>
  );
}

/** An arrow pointing up off a line, for bring forward. */
export function BringForwardIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 20V9M8 13l4-4 4 4" strokeWidth="1.8" />
      <path d="M4.5 4.5h15" strokeWidth="1.8" />
    </svg>
  );
}

/** A double arrow down, for send to back. */
export function SendToBackIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3v8M8.5 7.5 12 11l3.5-3.5" strokeWidth="1.8" />
      <path d="M12 13v8M8.5 17.5 12 21l3.5-3.5" strokeWidth="1.8" />
    </svg>
  );
}

/** A double arrow up, for bring to front. */
export function BringToFrontIcon(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M12 21v-8M8.5 16.5 12 13l3.5 3.5" strokeWidth="1.8" />
      <path d="M12 11V3M8.5 6.5 12 3l3.5 3.5" strokeWidth="1.8" />
    </svg>
  );
}
