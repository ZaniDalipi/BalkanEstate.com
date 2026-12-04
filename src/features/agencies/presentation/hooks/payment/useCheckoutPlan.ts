import { useMemo } from 'react';
import { usePublicProducts } from '@/src/shared/query/hooks/useProducts';
import { replacePlaceholders } from '@/src/shared/utils/featurePlaceholders';
import { DEFAULT_CHECKOUT_PLAN, type CheckoutPlan } from '../../../domain/agencyCheckout';
import { enterprisePlanFrom, findEnterpriseProduct } from '../../../domain/enterprisePlan';

/** The Enterprise plan creating an agency is paid with: price, period and features (the product's, else the defaults). */
export const useCheckoutPlan = (): CheckoutPlan => {
  const { data: products } = usePublicProducts('seller');
  return useMemo(() => {
    const product = findEnterpriseProduct(products);
    if (!product) return DEFAULT_CHECKOUT_PLAN;
    const features = product.features || DEFAULT_CHECKOUT_PLAN.features;
    return {
      ...enterprisePlanFrom(products, DEFAULT_CHECKOUT_PLAN),
      features: features.map(f => replacePlaceholders(f, product)),
    };
  }, [products]);
};
