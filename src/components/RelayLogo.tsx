import { useId } from "react";

const SIZES = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-11 w-11",
} as const;

/** Brand mark. Geometry and colors mirror public/favicon.svg. */
export function RelayLogo({
  size = "md",
  className = "",
}: {
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const gradientId = `relay-bg-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${SIZES[size]} ${className}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0f172a" />
          <stop offset="1" stopColor="#042f2e" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" fill={`url(#${gradientId})`} />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8" stroke="#34d399" strokeOpacity="0.35" />
      <circle cx="8.5" cy="16" r="2.75" fill="#34d399" />
      <path
        d="M13.5 10 19.5 16 13.5 22"
        stroke="#34d399"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 10 25.5 16 19.5 22"
        stroke="#2dd4bf"
        strokeOpacity="0.55"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
