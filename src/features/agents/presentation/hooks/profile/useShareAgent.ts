import { useEffect, useRef, useState } from 'react';
import type { Agent } from '@/src/shared/types/models';

const TOAST_MS = 3000;

/** Shares the profile (the system share sheet, else copies the link and shows "copied" for 3 s). */
export function useShareAgent(agent: Pick<Agent, 'name' | 'agencyName'>, isAgencyAgent: string | false) {
  const [showShareToast, setShowShareToast] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copyLink = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setShowShareToast(true);
    timer.current = setTimeout(() => setShowShareToast(false), TOAST_MS);
  };

  const handleShareAgent = async () => {
    const url = window.location.href;
    const shareData = {
      title: `${agent.name} - Real Estate Agent`,
      text: `Check out ${agent.name}, a real estate agent${isAgencyAgent ? ` at ${agent.agencyName}` : ''} on BalkanEstate`,
      url,
    };
    if (timer.current) clearTimeout(timer.current);
    try {
      if (navigator.share && navigator.canShare(shareData)) await navigator.share(shareData);
      else await copyLink(url);
    } catch {
      await copyLink(url);
    }
  };

  return { showShareToast, handleShareAgent };
}
