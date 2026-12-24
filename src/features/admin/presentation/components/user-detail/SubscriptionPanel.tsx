import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { User } from '../../hooks/useUserManager';
import { useUpdateUserListingCounter, useUpdateUserListingLimit } from '../../hooks/admin-data/useUserListingAdmin';

// ─── Subscription info + listing-limit override panel ───────────────────────
function SubscriptionPanel({ viewingUser, onUpdate: _onUpdate }: { viewingUser: User; onUpdate?: () => void }) {
  const { t } = useTranslation('admin');
  const currentLimit = viewingUser.subscription?.listingsLimit ?? 0;
  const [inputLimit, setInputLimit] = useState(String(currentLimit));
  const [displayLimit, setDisplayLimit] = useState(currentLimit);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  const [sendNotification, setSendNotification] = useState(true);

  // Monthly counter editor state
  const currentMonthlyCounter = viewingUser.subscription?.listingsCreatedThisMonth ?? 0;
  const [inputMonthlyCounter, setInputMonthlyCounter] = useState(String(currentMonthlyCounter));
  const [savedMonthly, setSavedMonthly] = useState(false);
  const [errMonthly, setErrMonthly] = useState('');
  const [resetMonthCheckbox, setResetMonthCheckbox] = useState(false);

  // React Query mutations — handle optimistic update + cache invalidation
  const counterMutation = useUpdateUserListingCounter();
  const limitMutation = useUpdateUserListingLimit();
  const savingMonthly = counterMutation.isPending;
  const saving = limitMutation.isPending;

  // Sync inputs only when switching to a different user. Doing so on counter
  // changes would stomp on the admin's in-progress edits; optimistic updates
  // already keep the "current:" label in sync with the server.
  useEffect(() => {
    setInputLimit(String(currentLimit));
    setDisplayLimit(currentLimit);
    setInputMonthlyCounter(String(currentMonthlyCounter));
    setSaved(false);
    setSavedMonthly(false);
    setErr('');
    setErrMonthly('');
    setResetMonthCheckbox(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewingUser._id]);

  // Track if value has changed from original
  const hasLimitChanged = Number(inputLimit) !== displayLimit;
  const hasCounterChanged = Number(inputMonthlyCounter) !== currentMonthlyCounter;

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Validation: ensure value is valid integer >= 0
  const validateNumber = (value: string): { valid: boolean; error?: string } => {
    const num = Number(value);
    if (value.trim() === '') return { valid: false, error: 'Value cannot be empty' };
    if (isNaN(num)) return { valid: false, error: 'Must be a valid number' };
    if (!Number.isInteger(num)) return { valid: false, error: 'Must be a whole number' };
    if (num < 0) return { valid: false, error: 'Cannot be negative' };
    if (num > 999) return { valid: false, error: 'Value too large (max 999)' };
    return { valid: true };
  };

  const handleSave = () => {
    // Validation
    const validation = validateNumber(inputLimit);
    if (!validation.valid) {
      setErr(validation.error || 'Invalid value');
      return;
    }

    const val = Number(inputLimit);
    if (val === displayLimit) {
      setErr('No change from current value');
      return;
    }

    setErr('');
    limitMutation.mutate(
      {
        userId: viewingUser._id,
        listingsLimit: val,
        sendNotification,
      },
      {
        onSuccess: (response) => {
          if (!response.success) {
            setErr(response.message || 'Failed to update listing limit');
            return;
          }
          // Persist the new value in local state — optimistic update
          // already patched the React Query cache, so the parent's
          // viewingUser will reflect this on next render too.
          setInputLimit(String(val));
          setDisplayLimit(val);
          setSaved(true);
          setTimeout(() => setSaved(false), 3000);
        },
        onError: (e: Error) => {
          setErr(e?.message || 'Error saving listing limit');
        },
      }
    );
  };

  const handleSaveMonthlyCounter = () => {
    const validation = validateNumber(inputMonthlyCounter);
    if (!validation.valid) {
      setErrMonthly(validation.error || 'Invalid value');
      return;
    }

    const val = Number(inputMonthlyCounter);
    if (val === currentMonthlyCounter && !resetMonthCheckbox) {
      setErrMonthly('No change from current value');
      return;
    }

    setErrMonthly('');
    counterMutation.mutate(
      {
        userId: viewingUser._id,
        listingsCreatedThisMonth: val,
        resetMonth: resetMonthCheckbox,
      },
      {
        onSuccess: () => {
          setSavedMonthly(true);
          setTimeout(() => setSavedMonthly(false), 3000);
          setResetMonthCheckbox(false);
        },
        onError: (e: Error) => {
          setErrMonthly(e?.message || 'Failed to update counter');
        },
      }
    );
  };

  return (
    <div className="bg-green-50 rounded-lg p-4 space-y-3">
      <h5 className="font-semibold text-gray-700">{t('userDetail.subscriptionSection')}</h5>

      {/* Status row */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-500">{t('userDetail.status')}</label>
          <p className="font-medium">
            {viewingUser.isSubscribed ? (
              <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                {viewingUser.subscriptionPlan || t('userDetail.active')}
              </span>
            ) : (
              <span className="text-gray-500">{t('userDetail.free')}</span>
            )}
          </p>
        </div>
        {viewingUser.subscriptionStatus && (
          <div>
            <label className="text-xs text-gray-500">{t('userDetail.subscriptionStatus')}</label>
            <p className="font-medium capitalize">{viewingUser.subscriptionStatus}</p>
          </div>
        )}
        <div>
          <label className="text-xs text-gray-500">{t('userDetail.enterpriseTier')}</label>
          <p className="font-medium">{viewingUser.isEnterpriseTier ? t('userDetail.yes') : t('userDetail.no')}</p>
        </div>
        {viewingUser.subscription?.tier && (
          <div>
            <label className="text-xs text-gray-500">{t('userDetail.tier')}</label>
            <p className="font-medium capitalize">{viewingUser.subscription.tier.replace(/_/g, ' ')}</p>
          </div>
        )}
      </div>

      {/* Subscription dates */}
      {viewingUser.isSubscribed && (
        <div className="grid grid-cols-2 gap-4 border-t border-green-200 pt-3">
          <div>
            <label className="text-xs text-gray-500">{t('admin:ui.userManagerDetail.started', 'Started')}</label>
            <p className="font-medium text-sm">{formatDisplayDate(viewingUser.subscriptionStartedAt)}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t('admin:ui.userManagerDetail.expires', 'Expires')}</label>
            <p className="font-medium text-sm">{formatDisplayDate(viewingUser.subscriptionExpiresAt)}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t('admin:ui.userManagerDetail.source', 'Source')}</label>
            <p className="font-medium text-sm capitalize">{viewingUser.subscriptionSource || '—'}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t('admin:ui.userManagerDetail.productName', 'Product Name')}</label>
            <p className="font-medium text-sm">{viewingUser.subscriptionProductName || '—'}</p>
          </div>
        </div>
      )}

      {/* Listing limit override */}
      <div className="border-t border-green-200 pt-3">
        <label className="text-xs font-semibold text-gray-600 block mb-1">
          {t('userDetail.listingLimitOverride')}
          <span className="font-normal text-gray-400 ml-1">
            {t('admin:ui.userManagerDetail.subListingslimit', '(sub.listingsLimit:')} {displayLimit} {t('admin:ui.userManagerDetail.activelistingslimit', '· activeListingsLimit:')} {viewingUser.activeListingsLimit ?? '—'} · {viewingUser.subscription?.activeListingsCount ?? 0} {t('admin:ui.userManagerDetail.active', 'active)')}
          </span>
        </label>
        <div className="flex items-center gap-2 mb-2">
          <input
            type="number"
            min={0}
            max={999}
            value={inputLimit}
            onChange={e => {
              setInputLimit(e.target.value);
              setSaved(false);
              setErr('');
            }}
            className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={saving}
          />
          <button
            onClick={handleSave}
            disabled={saving || !hasLimitChanged}
            className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
            title={!hasLimitChanged ? t('admin:ui.userManagerDetail.noChangesToSave', 'No changes to save') : t('admin:ui.userManagerDetail.saveChanges', 'Save changes')}
          >
            {saving ? t('userDetail.saving') : saved ? t('userDetail.saved') : t('userDetail.apply')}
          </button>
          <span className="text-xs text-gray-400">{t('admin:ui.userManagerDetail.listingsMonth', 'listings/month')}</span>
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer hover:bg-gray-100 p-1 rounded mb-2">
          <input
            type="checkbox"
            checked={sendNotification}
            onChange={e => setSendNotification(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 cursor-pointer"
            disabled={saving}
          />
          <span className="text-xs text-gray-600">{t('admin:ui.userManagerDetail.notifyUserOfLimitIncrease', 'Notify user of limit increase')}</span>
        </label>
        {err && <p className="text-xs text-red-600 font-medium mt-1">{err}</p>}
        {saved && <p className="text-xs text-green-600 font-medium mt-1">{t('admin:ui.userManagerDetail.limitUpdatedSuccessfully', '✓ Limit updated successfully')}</p>}
      </div>

      {/* Monthly listing counter */}
      <div className="border-t border-green-200 pt-3">
        <label className="text-xs font-semibold text-gray-600 block mb-1">
          {t('userDetail.monthlyListingCounter', 'Monthly Listing Counter')}
          <span className="font-normal text-gray-400 ml-1">
            {t('admin:ui.userManagerDetail.current', '(current:')} {currentMonthlyCounter})
          </span>
        </label>
        <div className="flex items-center gap-2 mb-2">
          <input
            type="number"
            min={0}
            max={999}
            value={inputMonthlyCounter}
            onChange={e => {
              setInputMonthlyCounter(e.target.value);
              setSavedMonthly(false);
              setErrMonthly('');
            }}
            className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={savingMonthly}
          />
          <button
            onClick={handleSaveMonthlyCounter}
            disabled={savingMonthly || (!hasCounterChanged && !resetMonthCheckbox)}
            className="px-4 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors"
            title={!hasCounterChanged && !resetMonthCheckbox ? t('admin:ui.userManagerDetail.noChangesToSave', 'No changes to save') : t('admin:ui.userManagerDetail.saveChanges', 'Save changes')}
          >
            {savingMonthly ? t('userDetail.saving') : savedMonthly ? t('userDetail.saved') : t('userDetail.apply')}
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm mb-2 cursor-pointer hover:bg-gray-100 p-1 rounded">
          <input
            type="checkbox"
            checked={resetMonthCheckbox}
            onChange={e => {
              setResetMonthCheckbox(e.target.checked);
              setSavedMonthly(false);
              setErrMonthly('');
            }}
            className="w-4 h-4 rounded border-gray-300 cursor-pointer"
            disabled={savingMonthly}
          />
          <span className="text-xs text-gray-600">{t('admin:ui.userManagerDetail.resetMonthresetdateToToday', 'Reset monthResetDate to today')}</span>
          {resetMonthCheckbox && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{t('admin:ui.userManagerDetail.willUpdate', 'Will update')}</span>}
        </label>
        {errMonthly && <p className="text-xs text-red-600 font-medium mt-1">{errMonthly}</p>}
        {savedMonthly && <p className="text-xs text-green-600 font-medium mt-1">{t('admin:ui.userManagerDetail.counterUpdatedSuccessfully', '✓ Counter updated successfully')}</p>}
      </div>
    </div>
  );
}

export default SubscriptionPanel;
