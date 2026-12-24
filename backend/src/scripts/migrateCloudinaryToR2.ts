/**
 * Move every Cloudinary image the site uses into R2, and point the database at it.
 *
 * What it does, per image:
 *   1. Finds the document that references it (any collection, any field —
 *      also URLs inside HTML/text) and works out whose it is:
 *        Property photo  → users/{sellerId}/listings/{propertyId}/photos/{id}
 *        floor plan      → users/{sellerId}/listings/{propertyId}/floorplans/{id}
 *        avatar          → users/{userId}/avatar/{id}
 *        licence         → users/{userId}/documents/license/{id}        (private)
 *        agency logo     → agencies/{agencyId}/logo/{id}
 *        chat image      → messages/{conversationId}/{id}
 *        …see modules/media/application/cloudinaryMigration.ts → classifyReference
 *      Anything it can't place goes to legacy/{cloudinary public id}.
 *   2. Downloads the original from Cloudinary, generates every display size
 *      with sharp, uploads them to R2 and records a MediaAsset in MongoDB
 *      (with source.cloudinaryPublicId, so the run can resume).
 *   3. Rewrites the URL to the R2 master and every `*publicId` field holding
 *      the Cloudinary id to the new R2 key — FileRecord included, so access
 *      control keeps working.
 * Plus the convention city photos (`city-{country}-{city}`), which nothing
 * references by URL: they go to cities/convention/{public id}.
 *
 * Images nobody references are not migrated — no point paying to store them.
 * Re-running is safe: migrated images are skipped, keys are deterministic.
 *
 * Dry run by default — prints what it would do. Pass --apply to migrate.
 *   npm run media:migrate                          (dry run)
 *   npm run media:migrate:apply
 *   … --collections=properties,users              only these collections
 *
 * Needs R2_* only. Cloudinary is read over plain HTTPS — no SDK, no API key.
 * Set CLOUDINARY_API_SECRET just for a run that has private (licence)
 * documents whose stored URL isn't signed; CLOUDINARY_CLOUD_NAME only if the
 * database has no Cloudinary URLs to learn it from. When the run reports
 * "Failed: 0" and the site looks right, delete the media in the Cloudinary
 * dashboard and close the account.
 */
import path from 'path';
import fs from 'fs';
import '../config/loadEnv';
import mongoose from 'mongoose';
// Every model with image references must be registered before the run.
import '../modules/properties/infrastructure/models/Property';
import '../modules/properties/infrastructure/models/ArchivedListing';
import '../modules/users/infrastructure/models/User';
import '../modules/agencies/infrastructure/models/Agent';
import '../modules/agencies/infrastructure/models/Agency';
import '../modules/business-directory/infrastructure/models/BusinessListing';
import '../modules/messaging/infrastructure/models/Message';
import '../modules/market/infrastructure/models/CityMarketData';
import '../modules/market/infrastructure/models/CityMarketSnapshot';
import '../modules/market/infrastructure/models/CityShowcase';
import '../modules/market/infrastructure/models/VillaDestination';
import '../modules/promotions/infrastructure/models/AdBanner';
import '../modules/notifications/infrastructure/models/SiteSettings';
import '../modules/content/infrastructure/models/News';
import '../modules/content/infrastructure/models/Article';
import '../modules/content/infrastructure/models/SiteContent';
import '../modules/notifications/infrastructure/models/EmailConfig';
import '../modules/content/infrastructure/models/Testimonial';
import '../modules/media/infrastructure/models/FileRecord';
import { runMigration, type MigrationOptions, type Stats } from '../modules/media/application/cloudinaryToR2';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const options: MigrationOptions = {
    apply: args.includes('--apply'),
    skipExternal: args.includes('--skip-external'),
    skipListings: args.includes('--skip-listings'),
    onlyCollections: args.find((a) => a.startsWith('--collections='))?.split('=')[1]?.split(',').filter(Boolean),
  };
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(uri);

  console.log(options.apply ? 'Migrating Cloudinary images to R2…' : 'DRY RUN — nothing will be uploaded or changed (pass --apply)');
  let stats: Stats;
  try {
    stats = await runMigration(options);
  } finally {
    await mongoose.disconnect();
  }

  const reportPath = path.resolve(process.cwd(), `media-migration-report-${Date.now()}.json`);
  fs.writeFileSync(reportPath, JSON.stringify({ finishedAt: new Date().toISOString(), apply: options.apply, ...stats }, null, 2));

  const verb = options.apply ? 'migrated' : 'would migrate';
  console.log(
    `\nDone. ${verb} ${stats.migrated} images (${Object.entries(stats.byKind).map(([k, n]) => `${k}: ${n}`).join(', ') || 'none'}), ` +
      `${stats.alreadyMigrated} already done, ` +
      (stats.leftOnCloudinary ? `${stats.leftOnCloudinary} images left on Cloudinary as asked, ` : '') +
      `${options.apply ? 'updated' : 'would update'} ${stats.docsUpdated} documents. ` +
      `Failed: ${stats.failed.length}. Report: ${reportPath}`
  );
  if (stats.failed.length > 0) process.exitCode = 1;
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
