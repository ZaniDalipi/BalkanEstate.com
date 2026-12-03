import type { DeviceTraits } from '../../domain/hintDevice';

const matches = (query: string): boolean => {
  try {
    return typeof window !== 'undefined' && !!window.matchMedia?.(query).matches;
  } catch {
    return false;
  }
};

/** Reads the device traits from the browser. */
export function readDeviceTraits(): DeviceTraits {
  const iosStandalone =
    typeof navigator !== 'undefined' && (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return {
    touch: matches('(pointer: coarse)'),
    installed: matches('(display-mode: standalone)') || iosStandalone,
  };
}
