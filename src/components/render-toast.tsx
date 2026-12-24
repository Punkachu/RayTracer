import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { StatusIcon } from './status-icon';

const LINGER_MS = 4000;

interface Props {
  message: string;
  /** Changes too often to be read aloud, so screen readers only get the message. */
  progress?: string;
  done: boolean;
}

/** Stays while there is work, says when it is done, then leaves. */
export function RenderToast({ message, progress, done }: Props) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
    if (!done) return;
    const timer = setTimeout(() => setDismissed(true), LINGER_MS);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <>
      <p role="status" className="sr-only">
        {message}
      </p>
      <div aria-hidden className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center sm:bottom-6">
        <AnimatePresence>
          {!(done && dismissed) && (
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="flex items-center gap-3 rounded-xl border border-line bg-raised py-3 pr-5 pl-4 font-medium"
            >
              <StatusIcon done={done} />
              <span>{message}</span>
              {progress && <span className="min-w-[4ch] text-right text-muted tabular-nums">{progress}</span>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
