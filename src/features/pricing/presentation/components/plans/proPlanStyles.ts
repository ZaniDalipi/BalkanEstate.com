/** How the Pro Yearly (highlighted) and Pro Monthly cards differ. */
export interface ProPlanStyle {
  wrapper: string;
  delay: number;
  card: string;
  metricBox: string;
  metricValue: string;
  checkCircle: string;
  checkIcon: string;
  button: string;
  buttonDisabled: string;
  fallbackDescription: string;
  fallbackFeatures: string[];
}

export const PRO_YEARLY_STYLE: ProPlanStyle = {
  wrapper: 'relative order-1 lg:order-1 pt-4 lg:-translate-y-4',
  delay: 0,
  card: 'rounded-2xl p-6 sm:p-8 flex flex-col bg-emerald-50 border-2 border-emerald-400 shadow-md h-full',
  metricBox: 'bg-white/80 rounded-xl p-3 text-center border border-emerald-100',
  metricValue: 'text-2xl font-bold text-emerald-600',
  checkCircle: 'flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center mt-0.5',
  checkIcon: 'w-3 h-3 text-emerald-600',
  button: 'text-white bg-primary hover:bg-primary-dark shadow-lg hover:shadow-md press-effect',
  buttonDisabled: 'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none',
  fallbackDescription: 'Best value for serious sellers',
  fallbackFeatures: [
    '{listingsLimit} listings per month',
    '3 promo coupons/month',
    'Unlimited AI chat',
    'Unlimited saved searches',
    'Advanced analytics',
    'Priority support',
  ],
};

export const PRO_MONTHLY_STYLE: ProPlanStyle = {
  wrapper: 'relative order-2 lg:order-2 pt-4',
  delay: 100,
  card: 'rounded-2xl p-6 sm:p-8 flex flex-col bg-white border border-gray-200 shadow-lg h-full',
  metricBox: 'bg-gray-50 rounded-xl p-3 text-center',
  metricValue: 'text-2xl font-bold text-primary',
  checkCircle: 'flex-shrink-0 w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center mt-0.5',
  checkIcon: 'w-3 h-3 text-gray-600',
  button: 'text-gray-700 bg-white border-2 border-gray-300 hover:border-primary hover:text-primary hover:shadow-lg press-effect',
  buttonDisabled: 'bg-gray-200 text-gray-500 cursor-not-allowed border-2 border-gray-200 shadow-none',
  fallbackDescription: 'Great for getting started',
  fallbackFeatures: [
    '{listingsLimit} listings per month',
    '3 promo coupons/month',
    'Unlimited AI chat',
    'Unlimited saved searches',
    'Basic analytics',
  ],
};
