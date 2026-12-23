import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { paths, withQuery } from '@/src/app/router/paths';

/** "Your Ad Here": links to the contact form as an advertising lead. */
const AdvertisePlaceholder: React.FC<{ boxStyle: React.CSSProperties; isTall: boolean }> = ({ boxStyle, isTall }) => {
  const { t } = useTranslation(['common']);
  const contactPath = withQuery(paths.contact(), { topic: 'advertise' });

  const goToAdvertise = (e: React.MouseEvent) => {
    // Let modified clicks (new tab) use the href; otherwise navigate in-app.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    navigate(contactPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <a
      href={localizePath(contactPath)}
      onClick={goToAdvertise}
      title={t('ads.advertiseCta', 'Advertise with us — get in touch')}
      style={{
        ...boxStyle,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        textAlign: 'center',
        padding: '18px 20px',
        // The ratio is a minimum here: on a phone 970:250 is ~100px, less
        // than the badge, title and button need, so the box grows to fit
        // them instead of clipping (no image inside to crop).
        overflow: 'visible',
        cursor: 'pointer',
        textDecoration: 'none',
        border: '1px solid rgba(60,60,67,0.18)',
        backgroundColor: '#f2f2f7',
        color: '#0252CD',
      }}
    >
      <span style={{ fontWeight: 600, fontSize: isTall ? 15 : 17, color: '#1c1c1e' }}>{t('ads.yourAdHere', 'Your Ad Here')}</span>
      <span style={{ fontSize: 11, fontWeight: 500, color: '#6e6e73' }}>{t('ads.advertiseWithUs', 'Advertise with us')}</span>
      <span style={{ marginTop: 4, fontSize: 10, fontWeight: 700, color: '#fff', background: '#0252CD', padding: '3px 10px', borderRadius: 9999 }}>
        {t('ads.getInTouch', 'Get in touch →')}
      </span>
    </a>
  );
};

export default AdvertisePlaceholder;
