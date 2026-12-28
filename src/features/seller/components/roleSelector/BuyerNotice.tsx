import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { Button } from '@/src/shared/components/ui/Button';

/** A buyer without a plan can't post: said before they fill in the form, not after. */
const BuyerNotice: React.FC = () => {
  const { t } = useTranslation(['seller']);
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-amber-900">{t('seller:errors.switchRoleRequired', 'Switch Role Required')}</p>
        <p className="mt-1 text-sm text-amber-900">
          {t('seller:errors.buyerCannotCreateListing', 'Buyers cannot create property listings. Please switch to Private Seller or Agent role to create listings.')}
        </p>
      </div>
      <Button onClick={() => navigate(paths.account())} className="min-h-[44px] flex-shrink-0 self-start sm:self-center">{t('seller:actions.switchRole', 'Switch Role')}</Button>
    </div>
  );
};

export default BuyerNotice;
