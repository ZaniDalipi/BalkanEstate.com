import { processInstantAlertsForProperty, processInstantPriceDropForProperty } from '../../modules/saved-searches/module';
import { setListingObservers } from '../../services/listingObservers';

/** Connects modules that must not import each other. */
export const composeModules = (): void => {
  setListingObservers({
    listingPublished: processInstantAlertsForProperty,
    priceChanged: processInstantPriceDropForProperty,
  });
};
