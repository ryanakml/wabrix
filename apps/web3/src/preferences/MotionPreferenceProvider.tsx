import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { MOTION_STORAGE_KEY, MotionPreferenceContext, type MotionPreference } from './motionPreference';

function readPreference(): MotionPreference {
  try {
    if (window.localStorage.getItem(MOTION_STORAGE_KEY) === 'reduced') return 'reduced';
  } catch {
    // Storage can be unavailable in restricted browsing contexts.
  }
  return 'full';
}

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [preference, setMotion] = useState<MotionPreference>(readPreference);
  const reducedMotion = preference === 'reduced';

  useEffect(() => {
    function syncPreference(event: StorageEvent) {
      if (event.key === MOTION_STORAGE_KEY || event.key === null) setMotion(readPreference());
    }
    window.addEventListener('storage', syncPreference);
    return () => window.removeEventListener('storage', syncPreference);
  }, []);

  const setPreference = useCallback((value: MotionPreference) => {
    setMotion(value);
    try {
      window.localStorage.setItem(MOTION_STORAGE_KEY, value);
    } catch {
      // The current tab can still use the selected preference.
    }
  }, []);

  const value = useMemo(() => ({ preference, reducedMotion, setPreference }), [preference, reducedMotion, setPreference]);

  return (
    <MotionPreferenceContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'never'}>{children}</MotionConfig>
    </MotionPreferenceContext.Provider>
  );
}
