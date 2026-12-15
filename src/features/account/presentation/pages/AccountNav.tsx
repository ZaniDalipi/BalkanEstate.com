import React from 'react';
import { useTranslation } from 'react-i18next';
import { NavPicture, SoftIcon } from '@/src/shared/illustrations';
import type { AccountTab } from '../../domain/accountTabs';
import { COMMON_NAV, SELLER_NAV, type NavItem } from './accountNavItems';
import TabButton from './TabButton';

interface Props {
  tab: AccountTab;
  sellerTabs: boolean;
  unreadViewings: number;
  pendingImports?: number;
  onOpen: (tab: AccountTab) => void;
  onLogout: () => void;
}

/** The account's tabs (the seller ones first, when the user has them) and sign out. */
const AccountNav: React.FC<Props> = ({ tab, sellerTabs, unreadViewings, pendingImports, onOpen, onLogout }) => {
  const { t } = useTranslation(['account']);
  const item = ({ tab: id, labelKey, fallback, icon }: NavItem) => (
    <TabButton
      key={id}
      tab={id}
      label={fallback ? t(labelKey, fallback) : t(labelKey)}
      icon={<SoftIcon name={icon} className="w-7 h-7" />}
      isActive={tab === id}
      onOpen={onOpen}
      hasUnread={id === 'viewings' && unreadViewings > 0}
      badgeCount={id === 'importReview' ? pendingImports : undefined}
    />
  );
  return (
    <nav className="space-y-2">
      {sellerTabs && SELLER_NAV.map(item)}
      {COMMON_NAV.map(item)}
      <button
        type="button"
        onClick={onLogout}
        className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all w-full text-left text-red-500 hover:bg-red-50/40 hover:border-red-200/40 border border-transparent backdrop-blur-sm mt-4"
      >
        <NavPicture name="logout" className="w-7 h-7" />
        <span>{t('account:logout')}</span>
      </button>
    </nav>
  );
};

export default AccountNav;
