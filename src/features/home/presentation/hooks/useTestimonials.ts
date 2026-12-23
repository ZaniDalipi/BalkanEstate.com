import { useQuery } from '@tanstack/react-query';
import type { Testimonial } from '../../domain/testimonials';
import { testimonialsQuery } from '../queries/homeQueries';

export type { Testimonial };

export function useTestimonials() {
  const { data = [], isPending, error } = useQuery(testimonialsQuery);
  return {
    testimonials: data,
    isLoading: isPending,
    error: error as Error | null,
  };
}
