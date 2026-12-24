import multer from 'multer';

const MB = 1024 * 1024;

/** An image held in memory, up to `maxMb`; anything else is refused before the handler runs. */
const imageUpload = (maxMb: number, options: { allowSvg: boolean }) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * MB },
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        cb(new Error('Only image files are allowed'));
        return;
      }
      if (!options.allowSvg && file.mimetype === 'image/svg+xml') {
        cb(new Error('SVG files are not allowed'));
        return;
      }
      cb(null, true);
    },
  });

export const logoUpload = imageUpload(5, { allowSvg: true });
/** Banners are shown to visitors as uploaded: an SVG could carry a script (stored XSS). */
export const adBannerUpload = imageUpload(5, { allowSvg: false });
export const destinationImageUpload = imageUpload(10, { allowSvg: true });
export const cityShowcaseImageUpload = imageUpload(10, { allowSvg: true });
