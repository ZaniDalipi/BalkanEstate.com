/**
 * What happens around the steps: the success screen sends the seller on after
 * SUCCESS_REDIRECT_MS, and the short steps (success, loading, payment) open at
 * the top of the page.
 */
import { useCallback, useEffect, useRef } from 'react';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SUCCESS_REDIRECT_MS, type Step } from '../../../domain/listingForm';
import { scrollPageToTop } from '../../dom/scrollPageToTop';

export const useListingStepEffects = (step: Step, redirectTo: string | undefined) => {
    // Kept so the redirect can be cancelled when the seller leaves first;
    // otherwise it would pull them back from wherever they went.
    const redirectTimerRef = useRef<number | null>(null);

    const scheduleDashboardRedirect = useCallback(() => {
        if (redirectTimerRef.current !== null) window.clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = window.setTimeout(() => {
            redirectTimerRef.current = null;
            navigate(redirectTo ?? paths.account());
        }, SUCCESS_REDIRECT_MS);
    }, [redirectTo]);

    useEffect(() => () => {
        if (redirectTimerRef.current !== null) {
            window.clearTimeout(redirectTimerRef.current);
            redirectTimerRef.current = null;
        }
    }, []);

    // Without this the page keeps the scroll position from the long form,
    // which left the success message off-screen with only the footer visible.
    useEffect(() => {
        if (step !== 'success' && step !== 'loading' && step !== 'payment') return;
        scrollPageToTop();
        // Again after the shorter step has painted: the container shrinks as
        // the form unmounts, and some browsers restore the old offset on reflow.
        const raf = requestAnimationFrame(scrollPageToTop);
        return () => cancelAnimationFrame(raf);
    }, [step]);

    return scheduleDashboardRedirect;
};
