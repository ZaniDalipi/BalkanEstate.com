import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { UPLOAD_PAGES } from './videoChoices';
import { FacebookIcon, InstagramIcon, TikTokIcon, YouTubeIcon } from './videoIcons';

/** Where sellers post the downloaded video. We host nothing — the listing links to the post. */
const PostToPlatforms: React.FC = () => {
  const { t } = useTranslation();
  const handleShare = useCallback((platform: keyof typeof UPLOAD_PAGES) => {
    window.open(UPLOAD_PAGES[platform], '_blank', 'noopener,noreferrer');
  }, []);

  return (
    <div className="border-t border-neutral-200 pt-6">
      <div className="flex items-center justify-center gap-2 mb-2">
        <SoftIcon name="share" className="w-6 h-6" />
        <h5 className="text-sm font-medium text-neutral-700">{t('seller:ui.videoGenerator.postItThenAddThe', 'Post it, then add the link to your listing')}</h5>
      </div>
      <p className="text-xs text-neutral-500 mb-4 text-center">
        {t('seller:ui.videoGenerator.uploadTheDownloadedFileTo', 'Upload the downloaded file to one of these, copy the post link, and paste it into your listing\'s video field.')}
      </p>

      <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto mb-4">
        {/* Instagram */}
        <button
          onClick={() => handleShare('instagram')}
          className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 hover:opacity-90 transition-opacity group"
          title={t('seller:ui.videoGenerator.shareToInstagram', 'Share to Instagram')}
        >
          <InstagramIcon className="w-6 h-6 text-white" />
          <span className="text-[10px] font-medium text-white">Instagram</span>
        </button>

        {/* TikTok */}
        <button
          onClick={() => handleShare('tiktok')}
          className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-black hover:bg-neutral-900 transition-colors group"
          title={t('seller:ui.videoGenerator.shareToTiktok', 'Share to TikTok')}
        >
          <TikTokIcon className="w-6 h-6 text-white" />
          <span className="text-[10px] font-medium text-white">TikTok</span>
        </button>

        {/* YouTube */}
        <button
          onClick={() => handleShare('youtube')}
          className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-red-600 hover:bg-red-700 transition-colors group"
          title={t('seller:ui.videoGenerator.shareToYoutube', 'Share to YouTube')}
        >
          <YouTubeIcon className="w-6 h-6 text-white" />
          <span className="text-[10px] font-medium text-white">YouTube</span>
        </button>

        {/* Facebook */}
        <button
          onClick={() => handleShare('facebook')}
          className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-blue-600 hover:bg-blue-700 transition-colors group"
          title={t('seller:ui.videoGenerator.shareToFacebook', 'Share to Facebook')}
        >
          <FacebookIcon className="w-6 h-6 text-white" />
          <span className="text-[10px] font-medium text-white">Facebook</span>
        </button>
      </div>

    </div>
  );
};

export default PostToPlatforms;
