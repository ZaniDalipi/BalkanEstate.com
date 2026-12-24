import axios from 'axios';
import sharp from 'sharp';
import { isR2Enabled } from '../../../infrastructure/storage/r2';
import { CITIES, conventionKey, publicId } from '../../../shared/places/conventionCityPhotos';
import { storeImage } from '../../media';
import { MediaAsset } from '../../media/models';

const BATCH_SIZE = 3;
const BATCH_DELAY_MS = 2500;

const HTTP = axios.create({
  timeout: 10000,
  headers: { 'User-Agent': 'BalkanEstate Research Bot/1.0' },
});

async function fetchWikiImageUrl(searchTerm: string): Promise<string | null> {
  try {
    const res = await HTTP.get(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchTerm)}`
    );
    return (res.data?.thumbnail?.source ?? res.data?.originalimage?.source ?? null) as string | null;
  } catch {
    return null;
  }
}

async function fetchCommonsImageUrl(city: string, country: string): Promise<string | null> {
  const queries = [`${city} ${country} skyline`, `${city} city center`, city];
  for (const q of queries) {
    try {
      const res = await HTTP.get('https://commons.wikimedia.org/w/api.php', {
        params: {
          action: 'query',
          generator: 'search',
          gsrsearch: `filetype:bitmap ${q}`,
          gsrnamespace: 6,
          gsrlimit: 5,
          prop: 'imageinfo',
          iiprop: 'url|size',
          iiurlwidth: 1200,
          format: 'json',
          origin: '*',
        },
      });
      const pages = Object.values((res.data?.query?.pages ?? {}) as Record<string, { title: string; imageinfo?: Array<{ thumburl: string; url: string; width: number; height: number }> }>);
      const valid = pages.filter(p => {
        const title = (p.title ?? '').toLowerCase();
        const info = p.imageinfo?.[0];
        return info && info.width > 400 && info.height > 300
          && !/(flag|map|coat|logo|emblem|locator|seal|plan)/.test(title);
      });
      if (valid.length > 0) {
        return valid[0].imageinfo![0].thumburl ?? valid[0].imageinfo![0].url;
      }
    } catch {
      continue;
    }
  }
  return null;
}

/** 1200×800, cropped toward the interesting part, never enlarged. */
const FRAME_WIDTH = 1200;
const FRAME_HEIGHT = 800;

async function imageExists(pid: string): Promise<boolean> {
  return Boolean(await MediaAsset.exists({ key: conventionKey(pid) }));
}

async function storeInR2(imageUrl: string, pid: string): Promise<boolean> {
  try {
    const res = await HTTP.get<ArrayBuffer>(imageUrl, { responseType: 'arraybuffer', maxContentLength: 25 * 1024 * 1024 });
    const framed = await sharp(Buffer.from(res.data), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(FRAME_WIDTH, FRAME_HEIGHT, { fit: 'cover', position: sharp.strategy.attention, withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();
    await storeImage(framed, {
      kind: 'city',
      context: {},
      key: conventionKey(pid),
      master: { preserveQuality: true },
      source: { url: imageUrl },
    });
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ✗ R2 upload failed: ${msg}`);
    return false;
  }
}

async function uploadFromUrl(imageUrl: string, pid: string): Promise<boolean> {
  if (!isR2Enabled()) {
    console.error('  ✗ R2 is not configured (R2_* in backend/.env)');
    return false;
  }
  return storeInR2(imageUrl, pid);
}

/** Find a photo of each featured city on Wikipedia / Commons and store it where the site looks for it. */
export async function seedCityImages(
  force = false,
  only?: string
): Promise<{ ok: number; skipped: number; failed: number }> {
  const targets = only
    ? CITIES.filter(c => `${c.city},${c.country}`.toLowerCase() === only.toLowerCase())
    : CITIES;

  let ok = 0, skipped = 0, failed = 0;

  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const batch = targets.slice(i, i + BATCH_SIZE);

    await Promise.all(batch.map(async ({ city, country, wikiAlt }) => {
      const pid = publicId(city, country);

      if (!force && await imageExists(pid)) {
        console.log(`  ⏩  ${city}, ${country}`);
        skipped++;
        return;
      }

      console.log(`  ⬇  ${city}, ${country} ...`);

      let url: string | null = null;

      // 1. Wikipedia REST API (primary name)
      url = await fetchWikiImageUrl(city);

      // 2. Try alternative Wikipedia title
      if (!url && wikiAlt) url = await fetchWikiImageUrl(wikiAlt);

      // 3. Try "City, Country" on Wikipedia
      if (!url) url = await fetchWikiImageUrl(`${city}, ${country}`);

      // 4. Wikimedia Commons search
      if (!url) url = await fetchCommonsImageUrl(city, country);

      if (!url) {
        console.error(`  ✗  No image found for ${city}, ${country}`);
        failed++;
        return;
      }

      const uploaded = await uploadFromUrl(url, pid);
      if (uploaded) {
        console.log(`  ✓  ${city}, ${country} → ${pid}`);
        ok++;
      } else {
        failed++;
      }
    }));

    if (i + BATCH_SIZE < targets.length) {
      await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  return { ok, skipped, failed };
}
