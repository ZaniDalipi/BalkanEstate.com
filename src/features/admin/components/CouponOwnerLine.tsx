import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CouponOwner } from '../hooks/usePromotionCouponData';

const KINDS = { agency: 'Agency', agent: 'Agent', user: 'User' } as const;

/** Who a coupon was made for: the agency, agent or user by name. */
const CouponOwnerLine: React.FC<{ owner: CouponOwner }> = ({ owner }) => {
  const { t } = useTranslation(['admin']);
  if (owner.kind === 'gone') return <div className="mt-1 text-xs text-gray-500">{t('admin:promotionCoupons.owner.gone', 'The account was deleted')}</div>;
  const below = owner.kind === 'agency' ? owner.person : owner.email;
  return (
    <div className="mt-1 max-w-xs text-sm">
      <div className="truncate font-medium text-gray-900" title={owner.name}>
        {owner.name} <span className="font-normal text-gray-500">· {t(`admin:promotionCoupons.owner.${owner.kind}`, KINDS[owner.kind])}</span>
      </div>
      {below !== owner.name && <div className="truncate text-xs text-gray-500" title={below}>{below}</div>}
    </div>
  );
};

export default CouponOwnerLine;
