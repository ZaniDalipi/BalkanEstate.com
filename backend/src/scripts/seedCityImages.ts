/**
 * seedCityImages.ts
 *
 * Fetches a representative image for each of the 89 featured cities from
 * Wikipedia / Wikimedia Commons and stores it in R2 where getCityImageUrl
 * (config/mediaConfig.ts) looks for it:
 *
 *   cities/convention/city-{country}-{city}/   (all sizes, + a MediaAsset record)
 *
 * Usage:
 *   npx ts-node backend/src/scripts/seedCityImages.ts            # skip existing
 *   npx ts-node backend/src/scripts/seedCityImages.ts --force    # overwrite all
 *   npx ts-node backend/src/scripts/seedCityImages.ts Athens,Greece  # single city
 */

import '../config/loadEnv';

import mongoose from 'mongoose';
import { isR2Enabled } from '../infrastructure/storage/r2';
import { seedCityImages } from '../modules/market/application/seedCityImages';

if (require.main === module) {
  const force = process.argv.includes('--force');
  const only = process.argv.find(a => a.includes(',') && !a.startsWith('--'));

  console.log(`\nSeed city images — ${force ? 'force mode' : 'skip existing'}${only ? ` — only: ${only}` : ''}\n`);

  // Each photo is recorded in MediaAsset, so the CLI needs the database too.
  const connect = (async () => {
    if (!isR2Enabled()) throw new Error('R2 is not configured (R2_* in backend/.env)');
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
    await mongoose.connect(process.env.MONGODB_URI);
  })();

  connect.then(() => seedCityImages(force, only)).then(async ({ ok, skipped, failed }) => {
    console.log(`\n✅  Done: ${ok} uploaded  ${skipped} skipped  ${failed} failed `);
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  }).catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}
