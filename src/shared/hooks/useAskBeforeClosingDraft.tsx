import React, { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import LeaveFormDialog from '../components/forms/LeaveFormDialog';

/**
 * Like `useAskBeforeClosing`, for a form in a modal that keeps a draft: the person can also close it
 * and find what they typed when they open it again. `discard` empties the fields and the draft.
 */
export const useAskBeforeClosingDraft = (filledIn: boolean, discard: () => void, onClose: () => void) => {
  const [asking, setAsking] = useState(false);
  const latest = useRef({ filledIn, discard, onClose });
  latest.current = { filledIn, discard, onClose };

  const requestClose = useCallback(() => {
    if (latest.current.filledIn) setAsking(true);
    else latest.current.onClose();
  }, []);

  const question: React.ReactNode = (
    <LeaveFormDialog
      open={asking}
      onStay={() => setAsking(false)}
      onKeepDraft={() => { setAsking(false); latest.current.onClose(); }}
      onDiscard={() => {
        // Emptied before the form goes away, or it would save the draft once more on its way out
        flushSync(() => { setAsking(false); latest.current.discard(); });
        latest.current.onClose();
      }}
    />
  );

  return { requestClose, question };
};
