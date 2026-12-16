const PATHS = {
  close: "M5 5l14 14M19 5L5 19",
  check: "M4 13l5 5L20 6",
  back: "M15 5l-7 7 7 7",
  arrow: "M4 12h15M13 6l6 6-6 6",
  warning: "M12 3L2 20h20zM12 10v4M12 17v.01",
  blocked: "M12 3a9 9 0 100 18 9 9 0 000-18zM6 6l12 12",
  soundOn: "M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12",
  soundOff: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6",
} as const;

/** Always decorative: the meaning has to be in a label or in text beside it. */
export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
