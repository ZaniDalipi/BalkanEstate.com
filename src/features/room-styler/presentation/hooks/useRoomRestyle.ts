import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { saveImage } from '@/src/shared/utils/pwa';
import { restyleRoom } from '../../data/roomStylerApi';
import { roomStylerKeys } from '../../data/roomStylerKeys';
import { downloadFileName, stylesFor, type StylerMode } from '../../domain/roomStyler';
import type { PhotoOwner } from '../../domain/photoOwner';

export type RestyleStatus = 'idle' | 'loading' | 'done' | 'error';

/** The chosen mode and style, and the restyle request with its result or error. `owner` names the listing or residence the photo belongs to. */
export function useRoomRestyle(sourceUrl: string, owner?: PhotoOwner) {
    const { t } = useTranslation(['property']);
    const queryClient = useQueryClient();

    const [mode, setMode] = useState<StylerMode>('interior');
    const styleOptions = stylesFor(mode);
    const [selectedStyle, setSelectedStyle] = useState<string>(stylesFor('interior')[0].id);
    const [status, setStatus] = useState<RestyleStatus>('idle');
    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Switch the style set when toggling interior/exterior; reset selection + result.
    const switchMode = useCallback((next: StylerMode) => {
        if (next === mode) return;
        setMode(next);
        setSelectedStyle(stylesFor(next)[0].id);
        setStatus('idle');
        setResultUrl(null);
        setErrorMsg(null);
    }, [mode]);

    const handleGenerate = useCallback(async () => {
        setStatus('loading');
        setErrorMsg(null);
        setResultUrl(null);
        try {
            const { imageDataUrl } = await restyleRoom(sourceUrl, selectedStyle, owner);
            setResultUrl(imageDataUrl);
            setStatus('done');
            // Refresh the meter so the bar reflects the just-consumed restyle.
            queryClient.invalidateQueries({ queryKey: roomStylerKeys.usage() });
        } catch (err) {
            const { statusCode, message } = (err ?? {}) as { statusCode?: number; message?: string };
            if (statusCode === 429) {
                setErrorMsg(message || t('property:roomStyler.limitReached', 'You have reached your monthly room-styling limit.'));
                setStatus('error');
                queryClient.invalidateQueries({ queryKey: roomStylerKeys.usage() });
            } else {
                setErrorMsg(message || t('property:roomStyler.genericError', 'Something went wrong. Please try again.'));
                setStatus('error');
            }
        }
    }, [sourceUrl, selectedStyle, owner, t, queryClient]);

    // A plain <a download> with a data: URL does nothing on iOS Safari and
    // opens an error page in the installed PWA, so go through saveImage.
    const handleDownload = useCallback(() => {
        if (!resultUrl) return;
        saveImage(resultUrl, downloadFileName(resultUrl, selectedStyle)).catch(() => {});
    }, [resultUrl, selectedStyle]);

    const selectedLabel = styleOptions.find(s => s.id === selectedStyle)?.label ?? '';

    return {
        mode, switchMode, styleOptions, selectedStyle, setSelectedStyle, selectedLabel,
        status, resultUrl, errorMsg, handleGenerate, handleDownload,
    };
}
