// Adapted from VengeanceUI's spotlight-navbar (MIT, see THIRD_PARTY_LICENSES.md).
// Changed from links to buttons, and the marker follows the value it is given.
import { animate, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

interface Props<T extends string> {
  label: string;
  items: readonly { id: T; name: string }[];
  value: T;
  disabled: boolean;
  onChange: (id: T) => void;
}

export function SpotlightNavbar<T extends string>({ label, items, value, disabled, onChange }: Props<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const markerX = useRef<number | null>(null);
  const [hovering, setHovering] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const nav = ref.current!;
    const target = () => {
      const item = nav.querySelector<HTMLElement>('[aria-pressed="true"]')!;
      return item.offsetLeft + item.offsetWidth / 2;
    };
    const place = (x: number) => {
      markerX.current = x;
      nav.style.setProperty('--marker-x', `${x}px`);
    };
    const movement =
      markerX.current === null || reduceMotion
        ? void place(target())
        : animate(markerX.current, target(), { type: 'spring', stiffness: 200, damping: 20, onUpdate: place });
    const observer = new ResizeObserver(() => {
      if (!movement || movement.state === 'finished') place(target());
    });
    observer.observe(nav);
    return () => {
      movement?.stop();
      observer.disconnect();
    };
  }, [value, reduceMotion]);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse') return;
        const { left } = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--spotlight-x', `${event.clientX - left}px`);
        setHovering(true);
      }}
      onPointerLeave={() => setHovering(false)}
      className="relative flex h-14 overflow-hidden rounded-xl border border-line bg-raised"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={disabled}
          aria-pressed={item.id === value}
          onClick={() => onChange(item.id)}
          className="relative z-10 flex-1 cursor-pointer rounded-xl px-5 text-base font-medium text-muted transition-colors duration-200 hover:text-ink disabled:cursor-default focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lamp aria-pressed:text-ink sm:px-7"
        >
          {item.name}
        </button>
      ))}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: hovering ? 1 : 0,
          background: 'radial-gradient(120px circle at var(--spotlight-x) 0%, rgb(255 217 160 / 0.14), transparent 70%)',
        }}
      />
      {/* The lamp over the selected level, and the light it casts. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(90px 64px at var(--marker-x) 0%, rgb(255 217 160 / 0.32), transparent 100%), linear-gradient(var(--color-lamp), var(--color-lamp)) calc(var(--marker-x) - 24px) 0 / 48px 3px no-repeat',
        }}
      />
    </div>
  );
}
