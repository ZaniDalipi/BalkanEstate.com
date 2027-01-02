import { processInstantAlertsForProperty, processInstantPriceDropForProperty } from '../../modules/saved-searches/module';
import { setListingObservers } from '../../modules/properties/module';
import { authenticateToken, endAllSessions } from '../../modules/identity';
import { setAccountModel } from '../../modules/identity/module';
import { setSessionEnder } from '../../modules/users/module';
import { User } from '../../modules/users/models';
import { setAccountAuthenticator } from '../../infrastructure/security/accountAuthenticator';

/** Connects modules that must not import each other. */
export const composeModules = (): void => {
  // Requests are signed in by the identity module's rule
  setAccountAuthenticator(authenticateToken);
  // Identity keeps the sign-in fields of the accounts the users module owns
  setAccountModel(() => User);
  setSessionEnder(endAllSessions);
  setListingObservers({
    listingPublished: processInstantAlertsForProperty,
    priceChanged: processInstantPriceDropForProperty,
  });
};
