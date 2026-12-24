import { useEffect, useState } from 'react';
import { getDefaultPhoneCountryCode } from '@/src/shared/constants/phoneCountryCodes';

/**
 * The phone country code for sign-up: guessed from the visitor's location each
 * time the window opens (Macedonia, +389, until then or when it can't tell).
 */
export function usePhoneCountryCode(isOpen: boolean) {
    const [code, setCode] = useState<string>('+389');
    useEffect(() => {
        if (!isOpen) return;
        let active = true;
        void getDefaultPhoneCountryCode().then((detected) => {
            if (active) setCode(detected);
        });
        return () => { active = false; };
    }, [isOpen]);
    return [code, setCode] as const;
}
