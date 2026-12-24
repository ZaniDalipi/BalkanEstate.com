/**
 * Which My Listings dialog is open, and for which listing. One at a time:
 * each action that needs confirming opens its dialog; confirming calls the
 * mutation and closes it.
 */
import { useCallback, useState } from 'react';
import type { TFunction } from 'i18next';
import type { Property } from '@/src/shared/types/models';
import { validateNotPastDate } from '@/src/shared/utils/validation';
import { reassignTarget } from '../../../domain/myListings';
import type { ListingActionId } from '../../../domain/listingActions';

export type MyListingsDialog =
    | { kind: 'none' }
    | { kind: 'sold'; id: string }
    | { kind: 'rented'; id: string; until: string; error: string | null }
    | { kind: 'available'; id: string }
    | { kind: 'reassign'; id: string; targetRole: 'agent' | 'private_seller' }
    | { kind: 'delete'; id: string }
    | { kind: 'promote'; property: Property; extension: boolean }
    | { kind: 'video'; property: Property };

export interface ListingMutations {
    renew: (id: string) => Promise<unknown>;
    markSold: (id: string) => Promise<unknown>;
    markRented: (id: string, until: string) => Promise<unknown>;
    markAvailable: (id: string) => Promise<unknown>;
    reassign: (id: string, targetRole: 'agent' | 'private_seller') => Promise<unknown>;
    remove: (id: string) => Promise<unknown>;
}

const NONE: MyListingsDialog = { kind: 'none' };

export const useMyListingsDialogs = (listings: Property[], mutations: ListingMutations, t: TFunction) => {
    const [dialog, setDialog] = useState<MyListingsDialog>(NONE);
    const close = useCallback(() => setDialog(NONE), []);
    const find = (id: string) => listings.find(p => p.id === id);

    /** A rental asks until when it is let; a sale just confirms. */
    const askSoldOrRented = (id: string) => {
        setDialog(find(id)?.listingType === 'rent' ? { kind: 'rented', id, until: '', error: null } : { kind: 'sold', id });
    };
    const askReassign = (id: string) => {
        const p = find(id);
        if (p) setDialog({ kind: 'reassign', id, targetRole: reassignTarget(p.createdAsRole) });
    };
    const openFor = (id: string, open: (p: Property) => MyListingsDialog) => {
        const p = find(id);
        if (p) setDialog(open(p));
    };

    const onAction = (action: ListingActionId, id: string) => {
        const handlers: Record<ListingActionId, () => void> = {
            promote: () => openFor(id, property => ({ kind: 'promote', property, extension: false })),
            extendPromotion: () => openFor(id, property => ({ kind: 'promote', property, extension: true })),
            video: () => openFor(id, property => ({ kind: 'video', property })),
            renew: () => { void mutations.renew(id); },
            moveToAgency: () => askReassign(id),
            moveToPrivate: () => askReassign(id),
            markSold: () => askSoldOrRented(id),
            markRented: () => askSoldOrRented(id),
            markAvailable: () => setDialog({ kind: 'available', id }),
        };
        handlers[action]();
    };

    const setRentedUntil = (until: string) =>
        setDialog(d => (d.kind === 'rented' ? { ...d, until, error: null } : d));

    /** Confirms the open dialog; a past "rented until" date is refused next to the field. */
    const confirm = () => {
        const d = dialog;
        if (d.kind === 'rented' && validateNotPastDate(d.until).isValid === false) {
            setDialog({ ...d, error: t('rental:status.rentedUntilInvalid', 'Choose today or a later date, or leave it empty.') });
            return;
        }
        close();
        if (d.kind === 'sold') void mutations.markSold(d.id);
        if (d.kind === 'rented') void mutations.markRented(d.id, d.until);
        if (d.kind === 'available') void mutations.markAvailable(d.id);
        if (d.kind === 'reassign') void mutations.reassign(d.id, d.targetRole);
        if (d.kind === 'delete') void mutations.remove(d.id);
    };

    return {
        dialog, close, confirm, onAction, setRentedUntil,
        askDelete: (id: string) => setDialog({ kind: 'delete', id }),
    };
};
