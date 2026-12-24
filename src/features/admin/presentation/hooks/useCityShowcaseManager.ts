import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCountryData } from '@/src/shared/geo/countries';
import { cityShowcaseKeys, cityDirectoryKeys } from '@/src/shared/query/queryKeys';
import { validateCityShowcase } from '@/src/shared/utils/validation';
import { getAdminCityShowcase, createCityShowcase, updateCityShowcase, deleteCityShowcase, importCitiesIntoShowcase, type AdminCityShowcase } from '../../data/cityShowcaseAdminApi';
import { ensureCityInDirectory } from '../../data/cityDirectoryApi';
import type { CityShowcaseDraft } from '../components/CityShowcaseForm';

interface UseCityShowcaseManager {
    rows: AdminCityShowcase[];
    isLoading: boolean;
    /** Set when the list itself could not be loaded — nothing to show at all. */
    loadError: string | null;
    /** Set when a save or delete failed. Cleared on the next attempt. */
    error: string | null;
    notice: string | null;
    saving: boolean;
    /** Validates, then creates or updates. Returns false if it never left. */
    save: (draft: CityShowcaseDraft) => boolean;
    remove: (row: AdminCityShowcase) => void;
    /** Copies the cities already in the database into the gallery. */
    importCities: () => void;
    importing: boolean;
    /** Cities the last import skipped for want of a photo. */
    missingPhoto: string[];
}

/** Draft (strings, for the form) → request body (typed, for the server). */
function toBody(draft: CityShowcaseDraft) {
    return {
        city: draft.city.trim(),
        country: draft.country.trim(),
        searchQuery: draft.searchQuery.trim(),
        imageUrl: draft.imageUrl.trim(),
        imagePublicId: draft.imagePublicId.trim() || undefined,
        imageCredit: draft.imageCredit.trim() || undefined,
        displayOrder: Number(draft.displayOrder),
        isActive: draft.isActive,
    };
}

/**
 * Server state and mutations for the city-showcase admin table.
 *
 * Separated from the component so the table stays a rendering concern: this
 * hook owns the cache, the optimistic updates and the error text, and hands
 * back only what the table paints.
 *
 * The list is React Query state, never fetched in an effect (backend/CLAUDE.md).
 * That is what makes the two sides agree quickly: a mutation writes its result
 * into the cache straight away so the table repaints in the same frame, the
 * request goes out underneath it, and whatever the database actually stored
 * replaces the guess when the refetch lands. A failed write rolls the cache
 * back to the snapshot taken before it, so the table can never sit showing an
 * edit the database rejected.
 */
export function useCityShowcaseManager(onSaved: () => void): UseCityShowcaseManager {
    const { t } = useTranslation(['admin']);
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [missingPhoto, setMissingPhoto] = useState<string[]>([]);

    const adminKey = cityShowcaseKeys.admin();

    const { data: rows = [], isLoading, isError } = useQuery({
        queryKey: adminKey,
        queryFn: async () => (await getAdminCityShowcase()).cities ?? [],
        staleTime: 5_000,
        refetchOnWindowFocus: true,
    });

    /** Both the admin table and the public gallery — invalidate together. */
    const invalidateAll = useCallback(
        () => queryClient.invalidateQueries({ queryKey: cityShowcaseKeys.all }),
        [queryClient],
    );

    /**
     * Applies `patch` to the cached list immediately and hands back the
     * snapshot to restore if the server refuses it.
     */
    const applyOptimistic = async (patch: (prev: AdminCityShowcase[]) => AdminCityShowcase[]) => {
        await queryClient.cancelQueries({ queryKey: adminKey });
        const previous = queryClient.getQueryData<AdminCityShowcase[]>(adminKey);
        queryClient.setQueryData<AdminCityShowcase[]>(adminKey, prev => patch(prev ?? []));
        return { previous };
    };

    const rollback = (ctx: { previous?: AdminCityShowcase[] } | undefined) => {
        if (ctx?.previous) queryClient.setQueryData(adminKey, ctx.previous);
    };

    const saveMutation = useMutation({
        mutationFn: async (draft: CityShowcaseDraft) => {
            const body = toBody(draft);
            // The country field is a closed `<select>` (see CityShowcaseForm),
            // so this can only miss if `BALKAN_COUNTRIES` itself is edited —
            // not a case a curator's save should silently swallow.
            const countryCode = getCountryData(body.country)?.code;
            if (!countryCode) throw new Error(`Unknown country: ${body.country}`);
            // Ensured before the panel is written, not after: a panel whose
            // city never made it into the directory would be the one gallery
            // entry the "Import cities from database" action and every other
            // city picker in the admin can never find again.
            await ensureCityInDirectory({ city: body.city, country: body.country, countryCode });
            return draft._id ? updateCityShowcase(draft._id, body) : createCityShowcase(body);
        },
        onMutate: async (draft: CityShowcaseDraft) => {
            setError(null);
            // Only an existing row can be patched in place. A new one has no id
            // until the server assigns it, and inventing a placeholder would
            // put a row on screen that cannot be edited or deleted until the
            // refetch lands — worse than waiting one round trip for it.
            if (!draft._id) return { previous: undefined };
            const id = draft._id;
            const body = toBody(draft);
            return applyOptimistic(prev =>
                prev.map(row => (row._id === id ? { ...row, ...body } : row)),
            );
        },
        onError: (err, _draft, ctx) => {
            rollback(ctx);
            // The server validates the same fields; surface its message so a
            // rejected photo or name reads as a reason, not a generic failure.
            setError(err instanceof Error ? err.message : t('admin:cityShowcase.saveError', 'Failed to save city panel'));
        },
        onSuccess: () => {
            onSaved();
            setNotice(t('admin:cityShowcase.saved', 'City panel saved'));
            // A brand-new city just ensured into the directory should be
            // pickable the moment the form reopens, not after its own
            // five-minute staleTime — see useCityDirectory.
            void queryClient.invalidateQueries({ queryKey: cityDirectoryKeys.all });
        },
        onSettled: invalidateAll,
    });

    const deleteMutation = useMutation({
        mutationFn: (row: AdminCityShowcase) => deleteCityShowcase(row._id),
        onMutate: async (row: AdminCityShowcase) => {
            setError(null);
            return applyOptimistic(prev => prev.filter(r => r._id !== row._id));
        },
        onError: (_err, _row, ctx) => {
            rollback(ctx);
            setError(t('admin:cityShowcase.deleteError', 'Failed to delete city panel'));
        },
        onSettled: invalidateAll,
    });

    /**
     * Pulls the cities already in the database into the gallery. Idempotent
     * server-side (matched on city + country), so pressing it again after the
     * market data grows brings in only what is missing.
     */
    const importMutation = useMutation({
        mutationFn: importCitiesIntoShowcase,
        onMutate: () => {
            setError(null);
            setMissingPhoto([]);
        },
        onSuccess: result => {
            setMissingPhoto(result.missingPhoto ?? []);
            setNotice(
                t('admin:cityShowcase.imported', 'Imported {{imported}} city/cities, {{present}} already in the gallery', {
                    imported: result.imported,
                    present: result.alreadyPresent,
                })
            );
        },
        onError: () => setError(t('admin:cityShowcase.importError', 'Failed to import cities from the database')),
        onSettled: invalidateAll,
    });

    const save = useCallback(
        (draft: CityShowcaseDraft) => {
            // Validated before the request so a bad row is rejected inline
            // rather than as a 400 (Claude.md: validation lives in validation.ts).
            const result = validateCityShowcase({
                city: draft.city,
                country: draft.country,
                searchQuery: draft.searchQuery,
                imageUrl: draft.imageUrl,
                displayOrder: draft.displayOrder,
                // The uniqueness rule is checked against the list this hook
                // already holds, so a duplicate is refused here rather than
                // becoming a second panel for a city that already has one.
                existingPanels: rows,
                panelId: draft._id,
            });
            if (!result.isValid) {
                setError(result.error ?? null);
                return false;
            }
            saveMutation.mutate(draft);
            return true;
        },
        [rows, saveMutation],
    );

    const remove = useCallback(
        (row: AdminCityShowcase) => deleteMutation.mutate(row),
        [deleteMutation],
    );

    return {
        rows,
        isLoading,
        loadError: isError ? t('admin:cityShowcase.loadError', 'Failed to load the city gallery') : null,
        error,
        notice,
        saving: saveMutation.isPending,
        save,
        remove,
        importCities: () => importMutation.mutate(),
        importing: importMutation.isPending,
        missingPhoto,
    };
}
