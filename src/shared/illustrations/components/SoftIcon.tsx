import React from 'react';
import { softIconUrl } from '../assets';
import type { IllustrationProps, SoftIconName } from '../types';
import { DecorativeImage } from './DecorativeImage';

/**
 * A soft 3D icon for use inside pages. Defaults to 24px.
 *
 * It keeps its size: `img { max-width: 100% }` makes an image count as 0px
 * wide when a flex row works out how far a button may shrink, so in a tight
 * row the button lost the icon's width and its label ran out of the pill.
 */
export const SoftIcon: React.FC<IllustrationProps<SoftIconName>> = ({ name, className }) => (
  <DecorativeImage src={softIconUrl(name)} className={`shrink-0 max-w-none ${className ?? 'w-6 h-6'}`} />
);
