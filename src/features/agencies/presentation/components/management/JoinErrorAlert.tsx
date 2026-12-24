import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRightIcon, ExclamationTriangleIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { isSubscriptionError } from '../../../domain/agencyManagement';

/** Why joining failed; a plan problem links to the plans. */
const JoinErrorAlert: React.FC<{ error: string }> = ({ error }) => {
  const { t } = useTranslation(['agencies', 'common']);
  if (!error) return null;
  return (
    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
      <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
      <div className="flex-1">
        <p className="text-sm text-red-700">{error}</p>
        {isSubscriptionError(error) && (
          <button
            type="button"
            onClick={() => navigate(paths.pricing())}
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors"
          >
            {t('agencies:management.viewPlans', 'View Plans & Upgrade')}
            <ArrowRightIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default JoinErrorAlert;
