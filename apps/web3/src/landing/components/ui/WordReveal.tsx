import { motion, useReducedMotion } from 'motion/react';
import type { HeadlineToken } from '../../data/content';
import { wordContainerVariants, wordItemVariants } from '../../data/motionTokens';

interface WordRevealProps {
  words: readonly HeadlineToken[];
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'blockquote';
  stagger?: number;
  delayChildren?: number;
  triggerOnMount?: boolean;
}

export function WordReveal({
  words,
  className = '',
  as = 'h2',
  stagger = 0.06,
  delayChildren = 0,
  triggerOnMount = false,
}: WordRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const MotionTag = motion[as];

  return (
    <MotionTag
      className={className}
      variants={wordContainerVariants(prefersReducedMotion ? 0 : stagger, delayChildren)}
      initial="hidden"
      {...(triggerOnMount
        ? { animate: 'visible' }
        : { whileInView: 'visible', viewport: { once: true, amount: 0.35 } })}
    >
      {words.map((token, idx) => (
        <span key={`${token.text}-${idx}`} className="inline">
          <motion.span
            variants={
              prefersReducedMotion
                ? {
                    hidden: { opacity: 0 },
                    visible: { opacity: 1, transition: { duration: 0.2 } },
                  }
                : wordItemVariants
            }
            className={`inline-block ${token.italic ? 'italic' : ''}`}
          >
            {token.text}
          </motion.span>
          {token.lineBreakAfter ? (
            <br className="hidden sm:block" />
          ) : idx < words.length - 1 ? (
            ' '
          ) : null}
        </span>
      ))}
    </MotionTag>
  );
}

export function FoyerSymbol({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 28V15C5 8.925 9.925 4 16 4C22.075 4 27 8.925 27 15V28H22.5V15C22.5 11.41 19.59 8.5 16 8.5C12.41 8.5 9.5 11.41 9.5 15V28H5Z"
        fill="currentColor"
      />
      <path
        d="M12.5 28V15.4C12.5 14.76 12.91 14.19 13.52 13.99L18.52 12.32C19.38 12.03 20.25 12.67 20.25 13.58V25.4L12.5 28Z"
        fill="currentColor"
        fillOpacity="0.72"
      />
    </svg>
  );
}

export const SteepSymbol = FoyerSymbol;
