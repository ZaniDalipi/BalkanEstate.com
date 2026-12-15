import React from 'react';
import { useTranslation } from 'react-i18next';
import type { StylerMode } from '../../../domain/roomStyler';
import type { RoomStyleOption } from '../../../domain/roomStyles';
import type { RestyleStatus } from '../../hooks/useRoomRestyle';

interface StylePickerProps {
    mode: StylerMode;
    switchMode: (mode: StylerMode) => void;
    styleOptions: RoomStyleOption[];
    selectedStyle: string;
    setSelectedStyle: (id: string) => void;
    status: RestyleStatus;
}

/** Interior or exterior, then one style from that set. */
const StylePicker: React.FC<StylePickerProps> = ({ mode, switchMode, styleOptions, selectedStyle, setSelectedStyle, status }) => {
    const { t } = useTranslation(['property']);
    return (
        <>
            {/* Interior / Exterior toggle */}
            <div className="mb-3 flex w-full rounded-lg border border-neutral-200 p-0.5 dark:border-neutral-700 sm:inline-flex sm:w-auto">
                {(['interior', 'exterior'] as const).map(m => (
                    <button
                        key={m}
                        type="button"
                        onClick={() => switchMode(m)}
                        disabled={status === 'loading'}
                        className={`flex-1 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 sm:flex-none ${
                            mode === m
                                ? 'bg-primary text-white'
                                : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                        aria-pressed={mode === m}
                    >
                        {m === 'interior'
                            ? t('property:roomStyler.interior', 'Interior')
                            : t('property:roomStyler.exterior', 'Exterior')}
                    </button>
                ))}
            </div>

            {/* Style picker */}
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                {t('property:roomStyler.chooseStyle', 'Choose a style')}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {styleOptions.map(style => {
                    const active = style.id === selectedStyle;
                    return (
                        <button
                            key={style.id}
                            type="button"
                            onClick={() => setSelectedStyle(style.id)}
                            disabled={status === 'loading'}
                            className={`rounded-xl border p-2.5 text-left transition-colors disabled:opacity-60 ${
                                active
                                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                    : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600'
                            }`}
                            aria-pressed={active}
                        >
                            <span className="block text-sm font-semibold text-neutral-900 dark:text-white">{style.label}</span>
                            <span className="block text-xs text-neutral-500 dark:text-neutral-400">{style.blurb}</span>
                        </button>
                    );
                })}
            </div>
        </>
    );
};

export default StylePicker;
