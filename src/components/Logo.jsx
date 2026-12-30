// TopFrame mark: a crowned frame holding the gold pick, with the rest of the roll fanned behind.
export function LogoMark({ size = 30 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect x="5" y="25" width="28" height="32" rx="6" transform="rotate(-18 19 41)" className="lm-card" />
      <rect x="31" y="25" width="28" height="32" rx="6" transform="rotate(18 45 41)" className="lm-card" />
      <rect x="15" y="22" width="34" height="36" rx="8" className="lm-frame" />
      <path d="M21.5 32v-4h4M38.5 28h4v4M42.5 48v4h-4M25.5 52h-4v-4" className="lm-marks" />
      <rect x="26" y="33" width="12" height="14" rx="3" className="lm-pick" />
      <path d="M19 21 L17 7 L25.5 13.5 L32 4 L38.5 13.5 L47 7 L45 21 Z" className="lm-crown" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <a className="wordmark" href="/" aria-label="TopFrame home">
      <LogoMark size={34} />
      <span>TopFrame</span>
    </a>
  );
}
