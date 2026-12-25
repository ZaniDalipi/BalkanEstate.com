import { useCallback, useRef, useState } from 'react';

/**
 * Focus ring modality. The drag hook focuses the track on pointerdown (so a
 * blur ends the drag and the arrow keys work straight after a tap), and Chrome
 * scores that programmatic focus as :focus-visible — which drew a ring around
 * the whole row on every touch. Track how focus arrived instead.
 */
export function useFocusModality(onBlur: () => void) {
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const focusFromPointer = useRef(false);

  const handlePointerDownCapture = useCallback(() => {
    focusFromPointer.current = true;
    setKeyboardFocus(false);
  }, []);

  const handleFocus = useCallback(() => {
    setKeyboardFocus(!focusFromPointer.current);
    focusFromPointer.current = false;
  }, []);

  const handleBlur = useCallback(() => {
    focusFromPointer.current = false;
    setKeyboardFocus(false);
    onBlur();
  }, [onBlur]);

  return { keyboardFocus, handlePointerDownCapture, handleFocus, handleBlur };
}
