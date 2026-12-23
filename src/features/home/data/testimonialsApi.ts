import { apiRequest } from '@/src/infrastructure/api';
import { FALLBACK_TESTIMONIALS, toTestimonials, type ApiTestimonial, type Testimonial } from '../domain/testimonials';

/** `GET /testimonials?limit=10`, public. Any failure shows the sample testimonials. */
export async function getTestimonials(): Promise<Testimonial[]> {
  try {
    const data = await apiRequest<{ testimonials?: ApiTestimonial[] }>('/testimonials?limit=10', { requiresAuth: false });
    return toTestimonials(data.testimonials || []);
  } catch {
    return FALLBACK_TESTIMONIALS;
  }
}
