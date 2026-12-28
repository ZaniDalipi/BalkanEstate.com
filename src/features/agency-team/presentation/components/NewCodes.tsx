import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/Button';
import { useMakeCodes } from '../hooks/useMakeCodes';

/** For the owner: a seat became free, so somebody new can be invited with a code. */
const NewCodes: React.FC<{ agencyId: string; free: number }> = ({ agencyId, free }) => {
  const { t } = useTranslation(['myPlan']);
  const { make, isMaking, hasFailed } = useMakeCodes(agencyId);
  return (
    <div className="mt-3">
      <Button variant="outline" size="sm" onClick={make} isLoading={isMaking} disabled={isMaking} className="min-h-[44px]">
        {t('myPlan:team.makeCodes', { defaultValue: 'Make new codes ({{number}})', number: free })}
      </Button>
      {hasFailed && <p role="alert" className="mt-2 text-sm text-red-700">{t('myPlan:team.makeCodesFailed', 'The codes were not made. Check your connection and try again.')}</p>}
    </div>
  );
};

export default NewCodes;
