import { useCallback, useEffect, useRef } from 'react';

/** A second tap this soon after saving is part of the first. */
const DOUBLE_TAP_MS = 1000;

/**
 * Tells whether a tap on `key` is a late second tap on what was just saved.
 * Without this it would undo a dose, or log another one.
 */
export const useSecondTap = (busy: boolean) => {
  const last = useRef({ key: '', at: 0 });
  useEffect(() => {
    if (!busy) last.current.at = Date.now();
  }, [busy]);

  return useCallback((key: string) => {
    const now = Date.now();
    if (key === last.current.key && now - last.current.at < DOUBLE_TAP_MS) {
      return true;
    }
    last.current = { key, at: now };
    return false;
  }, []);
};
