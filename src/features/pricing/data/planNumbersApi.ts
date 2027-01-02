import { apiRequest } from '@/src/shared/api';
import type { AllPlanNumbers } from '../domain/planNumbers';

export const getPlanNumbers = async (): Promise<AllPlanNumbers> => (await apiRequest<{ plans: AllPlanNumbers }>('/products/plan-numbers')).plans;
