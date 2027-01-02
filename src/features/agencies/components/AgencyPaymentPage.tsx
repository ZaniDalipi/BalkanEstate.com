import React, { useState, useEffect, useCallback, useRef } from 'react';
import { clearAgencyDraft } from '../utils/agencyDraft';
import { useTranslation } from 'react-i18next';
import WithPlanNumbers from '@/src/features/pricing/components/WithPlanNumbers';
import { amountText } from '@/src/features/pricing/domain/planNumbers';
import { useAppContext } from '@/context/AppContext';
import { createAgency } from '@/src/features/agencies/api/agencyApi';
import Footer from '@/components/shared/Footer';
import { ArrowLeftIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { apiRequest } from '@/src/shared/api';
import type { User } from '@/types';
import { validatePaymentRedirectUrl } from '@/src/utils/security';
import { replacePlaceholders, translateFeature } from '@/src/shared/utils/featurePlaceholders';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

interface EnterprisePlan {
  name: string;
  price: number;
  /** A year, shared by the whole agency, from the database product */
  listingsLimit?: number;
  interval: 'month' | 'year';
  productId: string;
  features: string[];
}

const DEFAULT_ENTERPRISE_PLAN: EnterprisePlan = {
  name: 'Enterprise',
  price: 999,
  interval: 'year',
  productId: 'seller_enterprise_yearly',
  features: [
    'Create & Manage Your Agency',
    'Full Analytics Dashboard',
    'Priority Support',
    'Team Management Tools',
  ],
};

const readAccount = async (): Promise<User> => (await apiRequest<{ user: User }>('/auth/me', { requiresAuth: true })).user;

const AgencyPaymentPage: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  const { state, dispatch } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [enterprisePlan, setEnterprisePlan] = useState<EnterprisePlan>(DEFAULT_ENTERPRISE_PLAN);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; finalPrice: number } | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const pendingAgencyData = state.pendingAgencyData;

  // Detect if user already has an Enterprise subscription and can skip payment
  const hasEnterpriseSubscription =
    state.currentUser?.subscription?.tier === 'agency_owner' ||
    state.currentUser?.subscriptionPlan?.toLowerCase().includes('enterprise') ||
    state.currentUser?.subscriptionPlan?.toLowerCase().includes('agency') ||
    state.currentUser?.isEnterpriseTier;

  const hasActiveSubscription =
    state.currentUser?.subscriptionStatus === 'active' ||
    state.currentUser?.subscriptionStatus === 'trial' ||
    state.currentUser?.subscriptionStatus === 'grace';

  const isConfirmMode = hasEnterpriseSubscription && hasActiveSubscription;

  // True once the agency exists: the empty form is no longer the place to go to
  const createdRef = useRef(false);

  // Redirect if no pending agency data
  useEffect(() => {
    if (!pendingAgencyData && !createdRef.current) {
      navigate(paths.createAgency());
    }
  }, [pendingAgencyData, dispatch]);

  // Fetch Enterprise plan from database (single source of truth)
  useEffect(() => {
    const fetchEnterprisePlan = async () => {
      setLoadingPlan(true);
      try {
        const data = await apiRequest<{ products?: any[] }>('/products?role=seller');
        const products = data.products || [];

        const enterprise = products.find((p: any) =>
          p.productId?.toLowerCase().includes('enterprise') ||
          p.name?.toLowerCase().includes('enterprise')
        );

        if (enterprise) {
          const rawFeatures: string[] = enterprise.features || DEFAULT_ENTERPRISE_PLAN.features;
          setEnterprisePlan({
            name: enterprise.name || 'Enterprise',
            price: enterprise.price || 999,
            listingsLimit: enterprise.listingsLimit,
            interval: enterprise.billingPeriod === 'monthly' ? 'month' : 'year',
            productId: enterprise.productId || 'seller_enterprise_yearly',
            features: rawFeatures.map((f: string) => replacePlaceholders(f, enterprise)),
          });
        }
      } catch (err) {
        // Error removed
      } finally {
        setLoadingPlan(false);
      }
    };

    fetchEnterprisePlan();
  }, []);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    setApplyingCoupon(true);
    setError('');

    try {
      const data = await apiRequest<any>('/discount-codes/validate', {
        method: 'POST',
        body: { code: couponCode.trim(), planId: enterprisePlan.productId, purchaseAmount: enterprisePlan.price },
        requiresAuth: true,
      });

      if (data.valid) {
        setAppliedCoupon({
          code: couponCode.trim(),
          discount: Math.round((1 - data.discount.finalPrice / enterprisePlan.price) * 100),
          finalPrice: data.discount.finalPrice,
        });
      } else {
        setError(data.message || t('payment.invalidCoupon', 'Invalid coupon code'));
      }
    } catch (err: any) {
      setError(err.message || t('payment.couponError', 'Failed to validate coupon'));
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
  };

  // The server works the price out again; this is only what the page shows.
  const finalPrice = appliedCoupon?.finalPrice ?? enterprisePlan.price;

  // One request at a time: a double click must not start two payments or create two agencies
  const busyRef = useRef(false);

  const handlePayment = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setIsLoading(true);
    setError('');

    try {
      if (finalPrice === 0 && appliedCoupon) {
        await apiRequest('/payments/apply-free-subscription', {
          method: 'POST', body: { productId: enterprisePlan.productId, discountCode: appliedCoupon.code }, requiresAuth: true,
        });
        dispatch({ type: 'SET_CURRENT_USER', payload: await readAccount() });
        return;
      }

      const data = await apiRequest<any>('/payments/create-payment', {
        method: 'POST',
        body: { productId: enterprisePlan.productId, discountCode: appliedCoupon?.code, amount: finalPrice },
        requiresAuth: true,
      });

      if (data.paymentUrl) {
        // Redirect to payment checkout (validated against allowlist)
        const validatedUrl = validatePaymentRedirectUrl(data.paymentUrl);
        if (validatedUrl) {
          window.location.href = validatedUrl;
        } else {
          setError(t('payment:errors.redirectBlocked', 'Payment redirect was blocked for security reasons. Please try again.'));
        }
      } else {
        setError(data.message || t('payment.error', 'Failed to initiate payment'));
      }
    } catch (err: any) {
      setError(err.message || t('payment.error', 'Failed to initiate payment. Please try again.'));
    } finally {
      busyRef.current = false;
      setIsLoading(false);
    }
  };

  // Handle direct agency creation when user already has Enterprise subscription
  const handleCreateAgency = async () => {
    if (!pendingAgencyData || busyRef.current) return;
    busyRef.current = true;

    setIsLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const agencyData = {
        ...pendingAgencyData,
        yearsInBusiness: pendingAgencyData.yearsInBusiness
          ? parseInt(pendingAgencyData.yearsInBusiness)
          : undefined,
      };

      const data = await createAgency(agencyData);

      createdRef.current = true;
      // The details stay until the page is left, they hold the success message up
      clearAgencyDraft(state.currentUser?.id);

      // Immediately refresh user data so the creator has access to the dashboard right away
      try {
        dispatch({ type: 'SET_CURRENT_USER', payload: await readAccount() });
      } catch {
        // Non-critical - still show success
      }

      const msg = [t('confirm.created', { name: pendingAgencyData.name, defaultValue: 'Your agency "{{name}}" has been created.' })];
      if (data.agentCoupons?.generated) {
        const codes = data.agentCoupons.codes?.map((c: { code: string }) => c.code).join(', ');
        if (data.agentCoupons.emailSent) msg.push(t('confirm.codesEmailed', 'We emailed you the codes for your agents.'));
        else if (codes) msg.push(t('confirm.codes', { codes, defaultValue: 'The codes for your agents: {{codes}}.' }));
        else msg.push(t('confirm.codesInDashboard', 'The codes for your agents are in the agency dashboard.'));
      }
      setSuccessMessage(msg.join(' '));

      // Navigate to agency details after a brief moment to show success message
      const agencySlug = data.agency?.slug;
      setTimeout(() => {
        dispatch({ type: 'SET_PENDING_AGENCY_DATA', payload: null });
        if (agencySlug) {
          navigate(paths.agency(agencySlug));
        } else {
          navigate(paths.agencyDashboard());
        }
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to create agency. Please try again.');
    } finally {
      busyRef.current = false;
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate(paths.createAgency());
  };

  if (!pendingAgencyData) {
    return null;
  }


  // ─── CONFIRM MODE: User already has Enterprise subscription ───────────────
  if (isConfirmMode) {
    return (
      <div className="min-h-screen" style={{ background: '#f8fafc' }}>
        {/* Header */}
        <div
          className="relative overflow-hidden py-12 sm:py-16 landscape:py-6"
          style={{ background: '#0f172a' }}
        >
          <div
            className="absolute rounded-full blur-3xl "
            style={{ top: 40, left: '10%', width: 288, height: 288, background: 'rgba(245,158,11,0.18)' }}
          />
          <div
            className="absolute rounded-full blur-3xl "
            style={{ bottom: 40, right: '10%', width: 384, height: 384, background: 'rgba(249,115,22,0.15)', animationDelay: '1s' }}
          />
          <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <button
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 mb-6 transition-colors"
              style={{ color: 'rgba(255,255,255,0.7)' }}
            >
              <ArrowLeftIcon className="w-5 h-5" />
              <span>{t('payment.backToDetails', 'Back to Agency Details')}</span>
            </button>
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg"
              style={{ background: 'rgba(255,255,255,0.95)' }}
            >
              <SoftIcon name="building" className="w-16 h-16" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4 landscape:text-2xl">
              {t('confirm.title', 'Create Your Agency')}
            </h1>
            <p className="text-lg" style={{ color: 'rgba(255,255,255,0.7)' }}>
              {t('confirm.subtitle', 'Your Enterprise subscription is active. Review the details and confirm.')}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {successMessage ? (
            <div className="bg-white rounded-2xl shadow-lg p-8 text-center border border-neutral-100">
              <SoftIcon name="check" className="w-16 h-16 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-neutral-800 mb-2">{t('agencies:ui.agencyPaymentPage.agencyCreated', 'Agency Created!')}</h2>
              <p className="text-neutral-600 mb-6">{successMessage}</p>
              <p className="text-sm text-neutral-500">{t('agencies:ui.agencyPaymentPage.redirectingToAgenciesPage', 'Redirecting to agencies page...')}</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
              <h2 className="text-xl font-bold text-neutral-800 mb-6">
                {t('confirm.reviewDetails', 'Review Agency Details')}
              </h2>

              {/* Agency Preview */}
              <div className="rounded-xl p-5 mb-6 border border-amber-200" style={{ background: '#fffbeb' }}>
                <div className="flex items-center gap-3 mb-4">
                  <SoftIcon name="building" className="w-12 h-12 flex-shrink-0" />
                  <div>
                    <h3 className="font-bold text-neutral-800 text-lg">{pendingAgencyData.name}</h3>
                    <p className="text-sm text-neutral-600">{pendingAgencyData.city}, {pendingAgencyData.country}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {pendingAgencyData.phone && (
                    <div className="flex flex-col">
                      <span className="text-neutral-500 text-xs uppercase tracking-wide">{t('agencies:ui.agencyPaymentPage.phone', 'Phone')}</span>
                      <span className="text-neutral-700 font-medium">{pendingAgencyData.phone}</span>
                    </div>
                  )}
                  {pendingAgencyData.email && (
                    <div className="flex flex-col">
                      <span className="text-neutral-500 text-xs uppercase tracking-wide">Email</span>
                      <span className="text-neutral-700 font-medium">{pendingAgencyData.email}</span>
                    </div>
                  )}
                  {pendingAgencyData.licenseNumber && (
                    <div className="flex flex-col">
                      <span className="text-neutral-500 text-xs uppercase tracking-wide">{t('agencies:ui.agencyPaymentPage.license', 'License')}</span>
                      <span className="text-neutral-700 font-medium">{pendingAgencyData.licenseNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Enterprise benefits reminder */}
              <div className="rounded-xl p-4 mb-6 border border-slate-700" style={{ background: '#1e293b' }}>
                <p className="text-amber-400 font-semibold text-sm mb-2">{t('agencies:ui.agencyPaymentPage.enterprisePlanActive', '✓ Enterprise Plan Active')}</p>
                <ul className="text-slate-300 text-sm space-y-1">
                  <li><WithPlanNumbers>{({ agency }) => t('agencies:ui.agencyPaymentPage.agentCodesWillBeEmailed', { codes: amountText(agency.seats), defaultValue: '• {{codes}} agent registration codes will be emailed to you' })}</WithPlanNumbers></li>
                  <li>{t('agencies:ui.agencyPaymentPage.monthlyListingPromotionCouponsIncluded', '• Monthly listing promotion coupons included')}</li>
                  <li>{t('agencies:ui.agencyPaymentPage.n7DayFeaturedAgencyTrial', '• 7-day featured agency trial starts immediately')}</li>
                </ul>
              </div>

              {/* Error display */}
              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
                  <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="flex-1 px-6 py-3 border border-neutral-300 text-neutral-700 rounded-xl hover:bg-neutral-50 font-medium transition-colors"
                >
                  {t('common:back', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={handleCreateAgency}
                  disabled={isLoading}
                  className="flex-1 px-6 py-3 text-white rounded-xl font-semibold transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ background: '#0252CD' }}
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Creating...
                    </span>
                  ) : t('confirm.createAgency', 'Create My Agency')}
                </button>
              </div>
            </div>
          )}
        </div>

        <Footer />
      </div>
    );
  }
  // ─── END CONFIRM MODE ────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-slate-900 py-12 sm:py-16 landscape:py-6">


        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <button
            onClick={handleGoBack}
            className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span>{t('payment.backToDetails', 'Back to Agency Details')}</span>
          </button>

          <div className="w-20 h-20 bg-white/95 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <SoftIcon name="creditCard" className="w-16 h-16" />
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 landscape:text-2xl">
            {t('payment.title', 'Complete Your Purchase')}
          </h1>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            {t('payment.subtitle', 'Subscribe to Enterprise plan to create your agency')}
          </p>
        </div>
      </div>

      {/* Progress indicator */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-md p-4 sm:p-6 border border-neutral-100">
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-white ring-2 ring-green-500 flex items-center justify-center">
                <SoftIcon name="check" className="w-7 h-7" />
              </div>
              <span className="text-sm font-medium text-green-600">{t('payment.steps.details', 'Agency Details')}</span>
            </div>
            <div className="w-12 h-1 bg-green-500 rounded-full" />
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-white ring-2 ring-amber-500 flex items-center justify-center">
                <SoftIcon name="creditCard" className="w-7 h-7" />
              </div>
              <span className="text-sm font-medium text-amber-600">{t('payment.steps.payment', 'Payment')}</span>
            </div>
            <div className="w-12 h-1 bg-neutral-200 rounded-full" />
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center">
                <SoftIcon name="building" className="w-7 h-7 grayscale opacity-50" />
              </div>
              <span className="text-sm font-medium text-neutral-400">{t('payment.steps.confirmation', 'Confirmation')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
            <h2 className="text-xl font-bold text-neutral-800 mb-6">
              {t('payment.orderSummary', 'Order Summary')}
            </h2>

            {/* Agency Preview */}
            <div className="bg-amber-50 rounded-xl p-4 mb-6 border border-amber-200">
              <div className="flex items-center gap-3 mb-3">
                <SoftIcon name="building" className="w-12 h-12 flex-shrink-0" />
                <div>
                  <h3 className="font-bold text-neutral-800">{pendingAgencyData.name}</h3>
                  <p className="text-sm text-neutral-600">{pendingAgencyData.city}, {pendingAgencyData.country}</p>
                </div>
              </div>
            </div>

            {/* Plan Details */}
            <div className="border-t border-neutral-100 pt-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-neutral-600">{enterprisePlan.name} {t('agencies:ui.agencyPaymentPage.plan', 'Plan')}</span>
                <span className="font-semibold">€{enterprisePlan.price}/{enterprisePlan.interval}</span>
              </div>

              {appliedCoupon && (
                <div className="flex justify-between items-center mb-2 text-green-600">
                  <span className="flex items-center gap-2">
                    <SoftIcon name="tag" className="w-5 h-5 flex-shrink-0" />
                    {t('agencies:ui.agencyPaymentPage.coupon', 'Coupon (')}{appliedCoupon.code})
                  </span>
                  <span>-{appliedCoupon.discount}%</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-neutral-100 mt-4">
                <span className="font-bold text-lg">{t('payment.total', 'Total')}</span>
                <span className="font-bold text-2xl text-primary">€{finalPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Coupon Input */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                {t('payment.couponCode', 'Have a coupon code?')}
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl p-3">
                  <div className="flex items-center gap-2 text-green-700">
                    <SoftIcon name="check" className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium">{appliedCoupon.code}</span>
                    <span className="text-sm">(-{appliedCoupon.discount}%)</span>
                  </div>
                  <button
                    onClick={removeCoupon}
                    className="text-sm text-red-600 hover:text-red-700"
                  >
                    {t('common:remove', 'Remove')}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder={t('payment.enterCoupon', 'Enter coupon code')}
                    className="flex-1 min-w-0 px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-primary"
                    onKeyDown={(e) => e.key === 'Enter' && !applyingCoupon && couponCode.trim() && handleApplyCoupon()}
                  />
                  <button
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon || !couponCode.trim()}
                    className="flex-shrink-0 px-5 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {applyingCoupon ? '...' : t('payment.apply', 'Apply')}
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                {error}
              </div>
            )}
          </div>

          {/* Plan Features */}
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-neutral-100">
            <h2 className="text-xl font-bold text-neutral-800 mb-6 flex items-center gap-2">
              {t('payment.whatsIncluded', "What's Included")}
            </h2>

            <div className="space-y-4">
              {enterprisePlan.features.map((feature, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
                  <span className="text-neutral-700">{translateFeature(feature, t)}</span>
                </div>
              ))}
            </div>

            {/* Trust badges */}
            <div className="mt-8 pt-6 border-t border-neutral-100">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />
                  <span>{t('payment.securePayment', 'Secure Payment')}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <SoftIcon name="users" className="w-6 h-6 flex-shrink-0" />
                  <span>{t('payment.teamSupport', 'Team Support')}</span>
                </div>
                {!!enterprisePlan.listingsLimit && (
                  <div className="flex items-center gap-2 text-sm text-neutral-600">
                    <SoftIcon name="home" className="w-6 h-6 flex-shrink-0" />
                    <span>{t('pricing:featureTranslations.listingsPerYear', '{{count}} listings per year', { count: enterprisePlan.listingsLimit })}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  <SoftIcon name="chart" className="w-6 h-6 flex-shrink-0" />
                  <span>{t('payment.fullAnalytics', 'Full Analytics')}</span>
                </div>
              </div>
            </div>

            {/* Payment Button */}
            <div className="mt-6">
              <button
                onClick={handlePayment}
                disabled={isLoading}
                className="w-full py-4 px-6 rounded-xl font-bold text-lg shadow-lg bg-primary text-white hover:shadow-md transform  transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>{t('payment.processing', 'Processing...')}</span>
                  </>
                ) : (
                  <>
                    <SoftIcon name="creditCard" className="w-6 h-6 flex-shrink-0" />
                    <span>{finalPrice === 0 ? t('payment.activateFree', 'Activate Free') : t('payment.payNow', `Pay €${finalPrice.toFixed(2)}/${enterprisePlan.interval}`)}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AgencyPaymentPage;
