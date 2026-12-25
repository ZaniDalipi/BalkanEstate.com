import React, { memo } from 'react';
import {
  durationClassMap, variantAnimatedClasses, variantInitialClasses,
  type AnimationDuration, type AnimationVariant, type CommonHTMLElement,
} from './animationClasses';
import { useIntersectionObserver } from './useIntersectionObserver';

export interface AnimatedProps {
  children: React.ReactNode;
  variant?: AnimationVariant;
  duration?: AnimationDuration;
  delay?: number;
  className?: string;
  once?: boolean; // Only animate once when entering viewport
  threshold?: number; // Intersection observer threshold (0-1)
  as?: CommonHTMLElement;
}

/** Hidden until it scrolls into view, then animated in (once by default). */
export const Animated = memo(function Animated({
  children,
  variant = 'fadeInUp',
  duration = 'normal',
  delay = 0,
  className = '',
  once = true,
  threshold = 0.1,
  as: Component = 'div',
}: AnimatedProps) {
  const [ref, isVisible] = useIntersectionObserver({ threshold, once });

  const baseClasses = 'transition-all ease-out transform';
  const durationClass = durationClassMap[duration];
  const initialClass = variantInitialClasses[variant];
  const animatedClass = variantAnimatedClasses[variant];

  const delayStyle = delay > 0 ? { transitionDelay: `${delay}ms` } : undefined;

  return (
    <Component
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      className={`${baseClasses} ${durationClass} ${isVisible ? animatedClass : initialClass} ${className}`}
      style={delayStyle}
    >
      {children}
    </Component>
  );
});

/** A plain fade in. */
export const FadeIn = memo(function FadeIn({
  children,
  duration = 'normal',
  delay = 0,
  className = '',
  once = true,
}: Omit<AnimatedProps, 'variant'>) {
  return (
    <Animated variant="fadeIn" duration={duration} delay={delay} className={className} once={once}>
      {children}
    </Animated>
  );
});

export interface SlideInProps extends Omit<AnimatedProps, 'variant'> {
  direction?: 'up' | 'down' | 'left' | 'right';
}

/** Fades in while sliding from a side. */
export const SlideIn = memo(function SlideIn({
  children,
  direction = 'up',
  duration = 'normal',
  delay = 0,
  className = '',
  once = true,
}: SlideInProps) {
  const variantMap: Record<string, AnimationVariant> = {
    up: 'fadeInUp',
    down: 'fadeInDown',
    left: 'fadeInLeft',
    right: 'fadeInRight',
  };
  return (
    <Animated variant={variantMap[direction]} duration={duration} delay={delay} className={className} once={once}>
      {children}
    </Animated>
  );
});
