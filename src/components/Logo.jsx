// TopFrame mark: crop marks framing one gold frame — the pick.
export function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="15" fill="#0B0B0C" />
      <g fill="none" stroke="#F5F5F7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 24v-10h10M40 14h10v10M50 40v10H40M24 50H14V40" />
      </g>
      <rect x="23" y="23" width="18" height="18" rx="4" fill="#F5B83D" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <a className="wordmark" href="/" aria-label="TopFrame home">
      <LogoMark />
      <span>TopFrame</span>
    </a>
  );
}
