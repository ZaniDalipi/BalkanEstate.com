import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { villaDestinationKeys } from '@/src/shared/query/queryKeys';
import { validateVillaDestination } from '@/src/shared/utils/validation';
import { VILLA_DESTINATIONS } from '@/src/features/home';
import {
    getAdminVillaDestinations, createVillaDestination, updateVillaDestination, deleteVillaDestination,
    importDefaultVillaDestinations, uploadVillaDestinationImage, type AdminVillaDestination,
} from '../../data/villaDestinationAdminApi';
import {
    type DestinationDraft, destinationBody, missingDestinationCount, withDraftApplied,
} from '../../domain/villaDestinationDraft';

/**
 * The `query` of every destination the app ships with. The import endpoint
 * matches on exactly this field, so comparing against it tells an admin how
 * many shipped places are not in the database yet — otherwise a release that
 * adds destinations is invisible here until someone happens to press Import.
 */
const DEFAULT_DESTINATION_QUERIES = VILLA_DESTINATIONS.map(d => d.query);

/**
 * The villa destinations list and every change to it.
 *
 * The list is React Query state, not component state fetched in an effect
 * (backend/CLAUDE.md: never fetch in useEffect). That is what makes the two
 * sides agree quickly: a mutation writes the new row into the cache straight
 * away so the table repaints in the same frame, the request goes out
 * underneath it, and whatever the database actually stored replaces the guess
 * when the refetch lands. A failed write rolls the cache back to the snapshot
 * taken before it, so the table can never sit showing an edit the database
 * rejected. `refetchOnWindowFocus` and the poll cover the other direction — a
 * change made by a second admin, or by the seed script — without a WebSocket.
 */
export function useVillaDestinationsAdmin() {
    const { t } = useTranslation(['admin']);
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [editing, setEditing] = useState<DestinationDraft | null>(null);
    const [uploadingId, setUploadingId] = useState<string | null>(null);

    const adminKey = villaDestinationKeys.admin();

    const { data: rows = [], isLoading, isError } = useQuery({
        queryKey: adminKey,
        queryFn: async () => (await getAdminVillaDestinations()).destinations ?? [],
        staleTime: 5_000,
        refetchInterval: 15_000,
        refetchOnWindowFocus: true,
    });

    /** Both admin and public views of one collection — invalidate together. */
    const invalidateAll = () => queryClient.invalidateQueries({ queryKey: villaDestinationKeys.all });

    /** Applies `patch` to the cached list now and hands back the snapshot to restore if the server refuses it. */
    const applyOptimistic = async (patch: (prev: AdminVillaDestination[]) => AdminVillaDestination[]) => {
        await queryClient.cancelQueries({ queryKey: adminKey });
        const previous = queryClient.getQueryData<AdminVillaDestination[]>(adminKey);
        queryClient.setQueryData<AdminVillaDestination[]>(adminKey, prev => patch(prev ?? []));
        return { previous };
    };

    const rollback = (ctx: { previous?: AdminVillaDestination[] } | undefined) => {
        if (ctx?.previous) queryClient.setQueryData(adminKey, ctx.previous);
    };

    const saveMutation = useMutation({
        mutationFn: async (draft: DestinationDraft) => {
            const body = destinationBody(draft);
            return draft._id ? updateVillaDestination(draft._id, body) : createVillaDestination(body);
        },
        onMutate: async (draft: DestinationDraft) => {
            setError(null);
            // Only an existing row can be patched in place. A brand-new one has
            // no id until the server assigns it, and inventing a placeholder
            // would put a row on screen that cannot be edited or deleted until
            // the refetch lands — worse than waiting one round trip for it.
            if (!draft._id) return { previous: undefined };
            return applyOptimistic(prev => prev.map(r => (r._id === draft._id ? withDraftApplied(r, draft) : r)));
        },
        onError: (e, _draft, ctx) => {
            rollback(ctx);
            // The server validates coordinates too; surface its message so a
            // bad latitude reads as a reason rather than a generic failure.
            setError(e instanceof Error ? e.message : t('admin:villaDestinations.saveError', 'Failed to save destination'));
        },
        onSuccess: () => {
            setEditing(null);
            setNotice(t('admin:villaDestinations.saved', 'Destination saved'));
        },
        onSettled: invalidateAll,
    });

    const deleteMutation = useMutation({
        mutationFn: (row: AdminVillaDestination) => deleteVillaDestination(row._id),
        onMutate: async (row: AdminVillaDestination) => {
            setError(null);
            return applyOptimistic(prev => prev.filter(r => r._id !== row._id));
        },
        onError: (_e, _row, ctx) => {
            rollback(ctx);
            setError(t('admin:villaDestinations.deleteError', 'Failed to delete destination'));
        },
        onSettled: invalidateAll,
    });

    /**
     * Pulls the built-in destinations into the database so they can be curated
     * here. Idempotent server-side (it matches on `query`), so pressing it
     * again after the shipped list grows brings in only what is missing.
     */
    const importMutation = useMutation({
        mutationFn: importDefaultVillaDestinations,
        onMutate: () => setError(null),
        onSuccess: result => {
            setNotice(
                t('admin:villaDestinations.imported', 'Imported {{imported}} destination(s), skipped {{skipped}} already present', {
                    imported: result.imported,
                    skipped: result.skipped,
                })
            );
        },
        onError: () => setError(t('admin:villaDestinations.importError', 'Failed to import the built-in destinations')),
        onSettled: invalidateAll,
    });

    // A failed load is the one case where there is nothing to show at all.
    const loadError = isError ? t('admin:villaDestinations.loadError', 'Failed to load villa destinations') : null;

    /** How many of the shipped destinations are not in the database yet. */
    const missingCount = useMemo(() => missingDestinationCount(rows, DEFAULT_DESTINATION_QUERIES), [rows]);

    const handleSave = (draft: DestinationDraft) => {
        // Validate before the request so a bad row is rejected inline rather
        // than as a 400 (Claude.md: validation lives in validation.ts).
        const result = validateVillaDestination(draft);
        if (!result.isValid) {
            setError(result.error ?? null);
            return;
        }
        saveMutation.mutate(draft);
    };

    const handleDelete = (row: AdminVillaDestination) => {
        if (!window.confirm(t('admin:villaDestinations.confirmDelete', 'Remove {{name}} from the home page?', { name: row.name }))) return;
        deleteMutation.mutate(row);
    };

    const handleImport = () => importMutation.mutate();

    /**
     * Stable identity on purpose. The editor keys an effect on this, and an
     * inline arrow here would give it a new one on every keystroke — the
     * draft lives in this hook's state, so it re-renders constantly while the
     * admin types.
     */
    const closeEditor = useCallback(() => setEditing(null), []);

    /** Uploads straight onto an existing row — the common case is swapping a photo. */
    const handleUpload = async (row: AdminVillaDestination, file: File) => {
        setUploadingId(row._id);
        setError(null);
        try {
            const form = new FormData();
            form.append('image', file);
            // `uploadRequest` rather than a hand-rolled fetch: it refreshes an
            // expired access token and retries, emits `session-expired` when
            // that fails, and waits for the CSRF cookie before posting.
            const data = await uploadVillaDestinationImage(form);
            await updateVillaDestination(row._id, { imageUrl: data.url, imagePublicId: data.publicId });
            // Paint the new photo before the refetch returns; the invalidate
            // right after replaces it with whatever the database stored.
            queryClient.setQueryData<AdminVillaDestination[]>(adminKey, prev =>
                (prev ?? []).map(r => (r._id === row._id ? { ...r, imageUrl: data.url, imagePublicId: data.publicId } : r)),
            );
            setNotice(t('admin:villaDestinations.imageUpdated', 'Photo updated'));
            await invalidateAll();
        } catch {
            setError(t('admin:villaDestinations.uploadError', 'Photo upload failed'));
        } finally {
            setUploadingId(null);
        }
    };

    return {
        rows, loading: isLoading, loadError, saving: saveMutation.isPending, importing: importMutation.isPending,
        missingCount, error, notice, editing, setEditing, uploadingId,
        handleSave, handleDelete, handleImport, closeEditor, handleUpload,
    };
}
