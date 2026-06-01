import { createContext, useContext } from 'react';

export type MotionPreference = 'full' | 'reduced';
export const MOTION_STORAGE_KEY = 'foyer-motion-preference';

export const MotionPreferenceContext = createContext<{
  preference: MotionPreference;
  reducedMotion: boolean;
  setPreference: (value: MotionPreference) => void;
} | null>(null);

export function useMotionPreference() {
  const context = useContext(MotionPreferenceContext);
  if (!context) throw new Error('useMotionPreference requires a MotionPreferenceProvider');
  return context;
}
