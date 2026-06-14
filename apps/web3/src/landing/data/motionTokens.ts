import type { Variants } from 'motion/react';

export const EASE = {
  /** Kurva standar Steep untuk transisi UI, tombol, dan reveal */
  standard: [0.4, 0, 0.2, 1] as const,
  /** Kurva keluar halus untuk word-by-word serif reveal & panel entrance */
  editorialOut: [0.22, 1, 0.36, 1] as const,
  /** Kurva morphing ketika kartu mengumpul (docking) ke dalam main stage */
  stageMorph: [0.32, 0.72, 0, 1] as const,
};

export const SPRING = {
  /** Spring untuk kartu mengambang yang berkumpul ke dashboard stage */
  cardDock: { type: 'spring' as const, stiffness: 140, damping: 22, mass: 0.9 },
  /** Spring halus untuk kursor "AF" dan floating chat bubbles */
  cursorFloat: { type: 'spring' as const, stiffness: 180, damping: 24, mass: 0.7 },
  /** Spring responsif untuk micro-interactions & tab indicator */
  micro: { type: 'spring' as const, stiffness: 320, damping: 28, mass: 0.6 },
};

export const wordContainerVariants = (stagger = 0.065, delayChildren = 0): Variants => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: stagger,
      delayChildren,
    },
  },
});

export const wordItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 14,
    filter: 'blur(8px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.55,
      ease: EASE.editorialOut,
    },
  },
};

export const fadeUpVariants = (delay = 0, yOffset = 18): Variants => ({
  hidden: {
    opacity: 0,
    y: yOffset,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      delay,
      ease: EASE.editorialOut,
    },
  },
});
