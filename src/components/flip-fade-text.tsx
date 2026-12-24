// Adapted from VengeanceUI's flip-fade-text (MIT, see THIRD_PARTY_LICENSES.md).
// Changed to flip only when the text changes, instead of cycling on a timer.
import { AnimatePresence, motion } from 'framer-motion';

const letter = {
  initial: { rotateX: 90, y: 20, opacity: 0 },
  animate: { rotateX: 0, y: 0, opacity: 1, transition: { duration: 0.4, ease: [0.2, 0.65, 0.3, 0.9] as const } },
  exit: { rotateX: -90, y: -20, opacity: 0, transition: { duration: 0.15, ease: 'easeIn' as const } },
};

export function FlipFadeText({ text }: { text: string }) {
  return (
    <span className="block" style={{ perspective: 1000 }}>
      <span className="sr-only">{text}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          aria-hidden
          className="block whitespace-nowrap"
          initial="initial"
          animate="animate"
          exit="exit"
          variants={{
            animate: { transition: { staggerChildren: 0.03 } },
            exit: { transition: { staggerChildren: 0.01 } },
          }}
        >
          {[...text].map((char, i) => (
            <motion.span key={i} className="inline-block" variants={letter}>
              {char}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
