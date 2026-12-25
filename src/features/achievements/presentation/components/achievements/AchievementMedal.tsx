import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { CheckCircleIcon } from '@/src/shared/icons';
import type { Achievement } from '../../../domain/achievement';
import { isExpired } from '../../../domain/achievementForm';
import { getTypeBadgeColors, getTypeIcon } from '../../../domain/achievementBadge';

const STAR_COUNT = 10;

/** The round medal: stars, the issuer, icon and title, a ribbon with the year (or expired), a verified dot. */
export const AchievementMedal: React.FC<{ achievement: Achievement }> = ({ achievement }) => {
  const { t } = useTranslation(['common', 'agents', 'agencies']);
  const typeIcon = getTypeIcon(achievement.type);
  const colors = getTypeBadgeColors(achievement.type);
  const expired = isExpired(achievement.expiryDate);
  const year = new Date(achievement.dateReceived).getFullYear();
  return (
    <div
      className="relative w-full"
      style={{ paddingBottom: '100%' }}
    >
      <div
        className="absolute inset-0 rounded-full flex items-center justify-center"
        style={{
          background: colors.bg,
          border: `4px solid ${colors.ring}`,
          boxShadow: `0 0 0 2px ${colors.bg}, 0 0 0 4px ${colors.ring}40, inset 0 0 40px rgba(0,0,0,0.4), 0 8px 32px rgba(0,0,0,0.35)`,
          opacity: expired ? 0.65 : 1,
        }}
      >
        {/* Inner decorative ring */}
        <div
          className="absolute inset-[10%] rounded-full"
          style={{ border: `1.5px solid ${colors.ring}50` }}
        />

        {/* Stars around perimeter */}
        {Array.from({ length: STAR_COUNT }).map((_, i) => {
          const angle = (i * 360) / STAR_COUNT;
          return (
            <span
              key={i}
              className="absolute text-[9px] sm:text-[10px] select-none"
              style={{
                top: '50%',
                left: '50%',
                color: colors.accent,
                transform: `rotate(${angle}deg) translateY(-43%) rotate(-${angle}deg)`,
                marginTop: '-0.5em',
                marginLeft: '-0.4em',
                opacity: 0.85,
              }}
            >
              ★
            </span>
          );
        })}

        {/* Org name at top */}
        <div
          className="absolute text-center px-2"
          style={{ top: '18%', left: 0, right: 0 }}
        >
          <p
            className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-wide truncate"
            style={{ color: colors.accent }}
          >
            {achievement.issuingOrganization}
          </p>
        </div>

        {/* Center: icon + title */}
        <div className="relative flex flex-col items-center z-10" style={{ marginTop: '-10%' }}>
          <SoftIcon name={typeIcon} className="w-7 h-7 sm:w-8 sm:h-8 mb-1" />
          <p
            className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-center leading-tight px-4"
            style={{ color: colors.text, wordBreak: 'break-word' }}
          >
            {achievement.title}
          </p>
        </div>

        {/* Ribbon / banner with year */}
        <div
          className="absolute left-0 right-0 flex items-center justify-center py-1.5"
          style={{ top: '62%', background: colors.ribbon }}
        >
          {/* ribbon side notches */}
          <div
            className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45"
            style={{ background: colors.ribbon }}
          />
          <div
            className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45"
            style={{ background: colors.ribbon }}
          />
          <p
            className="text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.2em]"
            style={{ color: colors.accent }}
          >
            {expired ? t('common:ui.achievementsSection.expired', 'EXPIRED') : `YEAR ${year}`}
          </p>
        </div>

        {/* Verified dot */}
        {achievement.isVerified && (
          <div
            className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center"
            style={{ background: '#16a34a', boxShadow: '0 0 6px #16a34a80' }}
            title={t('common:achievements.verified')}
          >
            <CheckCircleIcon className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
    </div>
  );
};
