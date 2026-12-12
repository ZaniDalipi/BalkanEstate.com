/**
 * Unfinished new listings are kept on this device while the seller works and
 * restored when they come back, for up to LISTING_DRAFT_TTL_MS (3 days).
 * Saving starts only once any stored draft was restored, so an empty form
 * never overwrites it on first render.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    clearListingDraft, draftHasContent, loadListingDraft, saveListingDraft, toStoredImage,
    LISTING_DRAFT_TTL_MS, type ListingDraft, type StoredImage,
} from '../../../data/listingDraftStorage';
import type { FloorPlanDraft, ImageData, ListingData, Mode, Step } from '../../../domain/listingForm';

/** What the form holds now. */
export interface DraftSnapshot {
    listingData: ListingData;
    images: ImageData[];
    floorplans: FloorPlanDraft[];
    selectedCountry: string;
    selectedCity: string;
    selectedRole: string;
    mode: Mode;
    step: Step;
}

interface Options {
    /** Null when nothing is kept (an edit, an imported listing, nobody signed in). */
    storageKey: string | null;
    snapshot: DraftSnapshot;
    onRestore: (draft: ListingDraft) => void;
}

/** Steps on which the seller is still filling the form in. */
export const isEditingStep = (step: Step) => step === 'init' || step === 'form' || step === 'preview';

const toDraft = (s: DraftSnapshot): ListingDraft => ({
    savedAt: Date.now(),
    listingData: s.listingData,
    images: s.images.map(toStoredImage).filter((i): i is StoredImage => i !== null),
    floorplans: s.floorplans
        .map(fp => { const stored = toStoredImage(fp); return stored ? { ...stored, label: fp.label } : null; })
        .filter((f): f is StoredImage & { label: string } => f !== null),
    selectedCountry: s.selectedCountry,
    selectedCity: s.selectedCity,
    selectedRole: s.selectedRole,
    mode: s.mode,
    step: s.step === 'init' ? 'init' : 'form',
});

export const useListingDraftAutosave = ({ storageKey, snapshot, onRestore }: Options) => {
    const [draftReady, setDraftReady] = useState(false);
    const [restoredDraft, setRestoredDraft] = useState<{ savedAt: number; expiresAt: number } | null>(null);
    /** Set once the listing exists (or the draft was thrown away): nothing more is saved. */
    const draftDoneRef = useRef(false);

    const onRestoreRef = useRef(onRestore);
    onRestoreRef.current = onRestore;
    const snapshotRef = useRef(snapshot);
    snapshotRef.current = snapshot;

    useEffect(() => {
        if (!storageKey) return;
        let cancelled = false;
        setDraftReady(false);
        loadListingDraft(storageKey).then(draft => {
            if (cancelled) return;
            if (draft) {
                onRestoreRef.current(draft);
                setRestoredDraft({ savedAt: draft.savedAt, expiresAt: draft.savedAt + LISTING_DRAFT_TTL_MS });
            }
            setDraftReady(true);
        });
        return () => { cancelled = true; };
    }, [storageKey]);

    const persistDraft = useCallback(() => {
        if (!storageKey || draftDoneRef.current) return;
        const draft = toDraft(snapshotRef.current);
        if (draftHasContent(draft)) {
            saveListingDraft(storageKey, draft);
        } else {
            clearListingDraft(storageKey);
        }
    }, [storageKey]);

    // Autosave shortly after each change while the seller is filling the form
    const { step, listingData, images, floorplans, selectedCountry, selectedCity, selectedRole, mode } = snapshot;
    useEffect(() => {
        if (!storageKey || !draftReady || draftDoneRef.current) return;
        if (!isEditingStep(step)) return;
        const timeout = window.setTimeout(persistDraft, 800);
        return () => window.clearTimeout(timeout);
    }, [storageKey, draftReady, persistDraft, step, listingData, images, floorplans, selectedCountry, selectedCity, selectedRole, mode]);

    // Save right away when leaving the form (back button, navigation, closing the tab)
    useEffect(() => {
        if (!storageKey || !draftReady) return;
        window.addEventListener('pagehide', persistDraft);
        return () => {
            window.removeEventListener('pagehide', persistDraft);
            persistDraft();
        };
    }, [storageKey, draftReady, persistDraft]);

    // Once the listing is created the draft is done
    useEffect(() => {
        if (!storageKey || step !== 'success') return;
        draftDoneRef.current = true;
        clearListingDraft(storageKey);
    }, [step, storageKey]);

    /** Throw away the restored draft (the caller empties the form). */
    const forgetDraft = useCallback(() => {
        if (storageKey) clearListingDraft(storageKey);
        setRestoredDraft(null);
    }, [storageKey]);

    /** Whether the form has anything worth asking about before leaving. */
    const hasUnsavedContent = !!storageKey && draftReady && isEditingStep(step) && draftHasContent(toDraft(snapshot));

    /** Leaving on purpose: drop the draft and save nothing more. */
    const abandonDraft = useCallback(() => {
        draftDoneRef.current = true;
        if (storageKey) clearListingDraft(storageKey);
    }, [storageKey]);

    return { draftReady, restoredDraft, draftDoneRef, forgetDraft, hasUnsavedContent, abandonDraft };
};
