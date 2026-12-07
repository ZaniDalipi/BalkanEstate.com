import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Privacy policy: how the visitor's location is used for "open house /
 * auction near you" (device position or Cloudflare's IP estimate, rounded,
 * never stored) and what "Directions" hands to Google Maps.
 */
const PrivacyLocationSection: React.FC = () => {
  const { t } = useTranslation('legal');
  return (
    <section>
      <h2 className="text-xl font-semibold text-gray-900 mb-3">
        {t('privacy.location.title', 'Your Location and Nearby Open Houses and Auctions')}
      </h2>
      <p className="text-gray-700 mb-3">
        {t('privacy.location.text', 'To tell you about open houses and auctions coming up near you, we work out roughly where you are:')}
      </p>
      <ul className="list-disc list-inside text-gray-700 space-y-2 ml-4">
        <li>{t('privacy.location.device', 'Device location: only if you have already allowed this site to use your location in your browser. We never ask for it just for this.')}</li>
        <li>{t('privacy.location.ip', 'Otherwise, an estimate from your IP address: our hosting provider, Cloudflare, gives a city-level estimate when the page asks for it.')}</li>
        <li>{t('privacy.location.rounded', 'Either way, the position is rounded to about 1 km, used only to find listings near you, and is not stored, logged or linked to your account.')}</li>
        <li>{t('privacy.location.seen', 'Which suggestions you have already seen or closed is remembered only in your own browser, so you do not see the same one twice.')}</li>
        <li>{t('privacy.location.directions', 'When you tap "Directions", the address of the home or auction opens in Google Maps, which then uses your location under Google\'s own privacy policy.')}</li>
      </ul>
      <p className="text-gray-700 mt-3">
        {t('privacy.location.basis', 'We do this on the basis of our legitimate interest in showing you relevant properties. You can turn off location access for this site in your browser settings at any time, and close the suggestion: it will not appear again during your visit.')}
      </p>
    </section>
  );
};

export default PrivacyLocationSection;
