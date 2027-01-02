import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { openExternal } from '@/src/shared/utils/externalUrl';

/** A photo in a message: opens full size; says so when it cannot load. */
const MessageImage: React.FC<{ imageUrl: string }> = ({ imageUrl }) => {
  const { t } = useTranslation(['messages']);
  const [error, setError] = useState(false);
  useEffect(() => { setError(false); }, [imageUrl]);

  if (error) {
    return <div className="p-3 bg-neutral-200 rounded-lg text-neutral-500 text-xs">{t('inbox.imageFailedToLoad')}</div>;
  }
  return (
    <img
      src={optimizeImageUrl(imageUrl, { width: 640 }) || imageUrl}
      alt={t('messages:ui.conversationView.annotatedProperty', 'Annotated property')}
      loading="lazy"
      decoding="async"
      className="max-w-full max-h-48 sm:max-h-64 h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
      onError={() => setError(true)}
      onClick={() => openExternal(imageUrl)}
    />
  );
};

export default MessageImage;
