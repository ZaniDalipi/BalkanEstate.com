import { TIME_LIGHTING } from '../Map3DConstants';
import type { TimePeriod } from '../../hooks/useShadowTimelapse';

/** The sky behind the time readout: the period's sky colour into its fog colour. */
export const skyGradient = (period: TimePeriod) =>
  `linear-gradient(135deg, ${TIME_LIGHTING[period].skyColor}cc, ${TIME_LIGHTING[period].fogColor}99)`;
