import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ACCESSORIES, CLOTHES_COLORS, CLOTHING, EYEBROWS, EYES, FACIAL_HAIR, FACIAL_HAIR_COLORS, HAIR_COLORS, MOUTHS, SKIN_COLORS,
  hairStylesFor, type AvatarChoice,
} from '../../domain/avatarChoices';
import type { AvatarOptions } from '../../domain/avatarOptions';
import type { Gender } from '../../domain/accountUser';
import { buildAvatarUrl } from './buildAvatarUrl';
import { ColorPicker, OptionSection, PillPicker, type LabelledChoice } from './AvatarPickers';

interface Props {
  options: AvatarOptions;
  gender?: Gender;
  onChange: <K extends keyof AvatarOptions>(key: K, value: AvatarOptions[K]) => void;
  onRandomize: () => void;
}

type Row = { key: keyof AvatarOptions; section: string; choices: AvatarChoice[]; picker: 'color' | 'pill' };

/** Build an avatar: the live preview, a randomize button, and a picker per feature. */
const AvatarCreateTab: React.FC<Props> = ({ options, gender, onChange, onRandomize }) => {
  const { t } = useTranslation(['account']);
  const previewUrl = useMemo(() => buildAvatarUrl(options), [options]);
  const label = (choices: AvatarChoice[]): LabelledChoice[] => choices.map(c => ({ value: c.value, label: t(c.labelKey) }));
  const isFemale = gender === 'female';

  const rows: Row[] = [
    { key: 'skinColor', section: 'skinColor', choices: SKIN_COLORS, picker: 'color' },
    { key: 'top', section: 'hairStyle', choices: hairStylesFor(gender), picker: 'pill' },
    { key: 'hairColor', section: 'hairColor', choices: HAIR_COLORS, picker: 'color' },
    { key: 'clothing', section: 'clothing', choices: CLOTHING, picker: 'pill' },
    { key: 'clothesColor', section: 'clothesColor', choices: CLOTHES_COLORS, picker: 'color' },
    { key: 'accessories', section: 'glasses', choices: ACCESSORIES, picker: 'pill' },
    ...(!isFemale ? [{ key: 'facialHair', section: 'facialHair', choices: FACIAL_HAIR, picker: 'pill' } as Row] : []),
    ...(!isFemale && options.facialHair ? [{ key: 'facialHairColor', section: 'beardColor', choices: FACIAL_HAIR_COLORS, picker: 'color' } as Row] : []),
    { key: 'eyes', section: 'eyes', choices: EYES, picker: 'pill' },
    { key: 'eyebrows', section: 'eyebrows', choices: EYEBROWS, picker: 'pill' },
    { key: 'mouth', section: 'mouth', choices: MOUTHS, picker: 'pill' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3">
        <div className="relative w-36 h-36 group">
          <div className="absolute inset-2 rounded-full bg-gradient-to-b from-neutral-300/60 to-neutral-400/40 blur-xl translate-y-3" />
          <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-white/70 shadow-[0_8px_32px_rgba(0,0,0,0.2),inset_0_-2px_6px_rgba(0,0,0,0.1)] bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100">
            <img src={previewUrl} alt={t('account:avatar.avatarPreviewAlt')} className="w-full h-full" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
        <button
          type="button"
          onClick={onRandomize}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary bg-white/50 backdrop-blur-sm rounded-xl hover:bg-white/70 transition-all border border-white/40 shadow-sm"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
          </svg>
          {t('account:avatar.randomize')}
        </button>
      </div>

      {rows.map(row => {
        const Picker = row.picker === 'color' ? ColorPicker : PillPicker;
        return (
          <OptionSection key={row.key} label={t(`account:avatar.sections.${row.section}`)}>
            <Picker items={label(row.choices)} selected={options[row.key]} onSelect={(v) => onChange(row.key, v)} />
          </OptionSection>
        );
      })}
    </div>
  );
};

export default AvatarCreateTab;
