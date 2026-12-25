/** The enter animations' variants, speeds and the Tailwind classes of each. */

export type AnimationVariant =
  | 'fadeIn'
  | 'fadeInUp'
  | 'fadeInDown'
  | 'fadeInLeft'
  | 'fadeInRight'
  | 'scaleIn'
  | 'slideInUp'
  | 'slideInDown'
  | 'slideInLeft'
  | 'slideInRight'
  | 'bounceIn'
  | 'blurIn';

export type AnimationDuration = 'fast' | 'normal' | 'slow' | 'slower';

export type CommonHTMLElement = 'div' | 'section' | 'article' | 'main' | 'aside' | 'header' | 'footer' | 'nav' | 'span' | 'p' | 'ul' | 'ol' | 'li';

export const durationClassMap: Record<AnimationDuration, string> = {
  fast: 'duration-200',
  normal: 'duration-300',
  slow: 'duration-500',
  slower: 'duration-700',
};

export const variantInitialClasses: Record<AnimationVariant, string> = {
  fadeIn: 'opacity-0',
  fadeInUp: 'opacity-0 translate-y-6',
  fadeInDown: 'opacity-0 -translate-y-6',
  fadeInLeft: 'opacity-0 translate-x-6',
  fadeInRight: 'opacity-0 -translate-x-6',
  scaleIn: 'opacity-0 scale-95',
  slideInUp: 'opacity-0 translate-y-full',
  slideInDown: 'opacity-0 -translate-y-full',
  slideInLeft: 'opacity-0 translate-x-full',
  slideInRight: 'opacity-0 -translate-x-full',
  bounceIn: 'opacity-0 scale-50',
  blurIn: 'opacity-0 blur-sm',
};

export const variantAnimatedClasses: Record<AnimationVariant, string> = {
  fadeIn: 'opacity-100',
  fadeInUp: 'opacity-100 translate-y-0',
  fadeInDown: 'opacity-100 translate-y-0',
  fadeInLeft: 'opacity-100 translate-x-0',
  fadeInRight: 'opacity-100 translate-x-0',
  scaleIn: 'opacity-100 scale-100',
  slideInUp: 'opacity-100 translate-y-0',
  slideInDown: 'opacity-100 translate-y-0',
  slideInLeft: 'opacity-100 translate-x-0',
  slideInRight: 'opacity-100 translate-x-0',
  bounceIn: 'opacity-100 scale-100',
  blurIn: 'opacity-100 blur-0',
};
