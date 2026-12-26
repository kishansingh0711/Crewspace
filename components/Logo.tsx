/** C mark: an open ring for the space, two dots for the crew. */
export default function Logo() {
  return (
    <span className="logo" aria-hidden style={{ background: "transparent", color: "inherit" }}>
      <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.5 6a9 9 0 1 0 0 12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="11.5" cy="12" r="3" fill="var(--accent)" />
        <circle cx="19" cy="12" r="2" />
      </svg>
    </span>
  );
}
