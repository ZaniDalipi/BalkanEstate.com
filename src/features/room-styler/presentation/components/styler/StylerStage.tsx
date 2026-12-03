import React from 'react';
import { useTranslation } from 'react-i18next';
import BeforeAfterSlider from '../BeforeAfterSlider';
import type { RestyleStatus } from '../../hooks/useRoomRestyle';

interface StylerStageProps {
    sourceUrl: string;
    backdropUrl: string;
    aspect: number | null | undefined;
    status: RestyleStatus;
    resultUrl: string | null;
    selectedLabel: string;
}

/**
 * Preview / result — the whole photo is always visible. The stage inside the
 * frame takes the picture's own proportions, so a portrait photo gets a portrait
 * stage rather than being cropped or pillarboxed into a landscape box, and a
 * blurred copy of the photo fills whatever room is left over.
 */
const StylerStage: React.FC<StylerStageProps> = ({ sourceUrl, backdropUrl, aspect, status, resultUrl, selectedLabel }) => {
    const { t } = useTranslation(['property']);
    return (
        <div className="relative mb-3 flex h-[46vh] items-center justify-center overflow-hidden rounded-xl bg-neutral-900 sm:h-[58vh] lg:h-[68vh]">
            <img
                src={backdropUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 select-none object-cover opacity-60 blur-2xl"
            />

            <div
                className="relative h-full max-w-full"
                style={{ aspectRatio: aspect ?? 4 / 3 }}
            >
                {status === 'done' && resultUrl ? (
                    <BeforeAfterSlider
                        beforeSrc={sourceUrl}
                        afterSrc={resultUrl}
                        beforeLabel={t('property:roomStyler.before', 'Original')}
                        afterLabel={selectedLabel}
                        className="h-full w-full"
                    />
                ) : (
                    <img
                        src={sourceUrl}
                        alt={t('property:roomStyler.roomPhoto', 'Room photo')}
                        className="h-full w-full object-contain"
                        crossOrigin="anonymous"
                    />
                )}
            </div>

            {status === 'loading' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 px-4 text-center backdrop-blur-sm">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
                    <p className="text-sm font-medium text-white">
                        {t('property:roomStyler.generating', 'Restyling in {{style}}…', { style: selectedLabel })}
                    </p>
                </div>
            )}
        </div>
    );
};

export default StylerStage;
