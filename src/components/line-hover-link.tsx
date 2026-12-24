// Adapted from VengeanceUI's line-hover-link, "slide" variant (MIT, see THIRD_PARTY_LICENSES.md).
// Changed to Tailwind classes, with a faint line at rest so it reads as a link,
// and a taller invisible tap area.
import type { ReactNode } from 'react';

export function LineHoverLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="group relative inline-block whitespace-nowrap rounded-sm py-1 text-ink before:absolute before:inset-x-0 before:-inset-y-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lamp"
    >
      {children}
      <span className="absolute inset-x-0 bottom-0.5 h-px bg-line" />
      <span className="absolute inset-x-0 bottom-0.5 h-px origin-right scale-x-0 bg-lamp transition-transform duration-300 group-hover:origin-left group-hover:scale-x-100 group-focus-visible:origin-left group-focus-visible:scale-x-100 motion-reduce:transition-none" />
    </a>
  );
}
