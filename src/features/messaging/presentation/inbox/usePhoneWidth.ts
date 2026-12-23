import { useEffect, useState } from 'react';
import { isPhoneWidth } from '../../domain/inboxLayout';

/** Is the window phone-sized? Follows resizes. */
export function usePhoneWidth(): boolean {
  const [phone, setPhone] = useState(() => isPhoneWidth(window.innerWidth));
  useEffect(() => {
    const check = () => setPhone(isPhoneWidth(window.innerWidth));
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return phone;
}
