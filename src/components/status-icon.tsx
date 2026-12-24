// Adapted from VengeanceUI's icon-status (MIT, see THIRD_PARTY_LICENSES.md; shapes from Lucide, ISC).
// Changed to the two states used here: a spinner that closes into a ring with a check.
const DRAW =
  'transition-[opacity,stroke-dashoffset,stroke-dasharray] duration-[250ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none';

export function StatusIcon({ done }: { done: boolean }) {
  // Into loading the rings trade places at once; out of it, after the spinner has closed.
  const swap = done ? 'visibility 0s linear 250ms' : 'none';
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-6 shrink-0 overflow-visible text-lamp"
    >
      <g
        className="origin-center animate-spin motion-reduce:animate-none"
        style={{ animationPlayState: done ? 'paused' : 'running', visibility: done ? 'hidden' : 'visible', transition: swap }}
      >
        <circle cx="12" cy="12" r="10" pathLength={1} className={DRAW} style={{ strokeDasharray: done ? '1 0' : '0.7 0.3' }} />
      </g>
      <circle cx="12" cy="12" r="10" style={{ visibility: done ? 'visible' : 'hidden', transition: swap }} />
      <path
        d="m8 12 2.5 2.5L16 9"
        pathLength={1}
        strokeDasharray={1}
        className={DRAW}
        style={{ opacity: done ? 1 : 0, strokeDashoffset: done ? 0 : 1, transitionDelay: done ? '80ms' : '0ms' }}
      />
    </svg>
  );
}
