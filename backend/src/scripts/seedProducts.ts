import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import Product from '../modules/billing/infrastructure/models/Product';
import { PRODUCTS } from '../modules/billing/domain/productCatalogue';
import { scriptLogger } from '../infrastructure/logging/logger';

const log = scriptLogger.child('SeedProducts');

// Load environment-specific config
const env = process.env.NODE_ENV || 'development';
const envFile = env === 'development' ? '.env' : `.env.${env}`;
dotenv.config({ path: path.resolve(__dirname, '../../', envFile) });

log.info(`🌍 Environment: ${env.toUpperCase()}`);

async function seedProducts() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/balkan-estate';
    await mongoose.connect(mongoUri);
    log.info('✅ Connected to MongoDB');

    // Insert/update products
    for (const productData of PRODUCTS) {
      await Product.findOneAndUpdate(
        { productId: productData.productId },
        productData,
        { upsert: true, new: true }
      );
      log.info(`✅ Seeded product: ${productData.name} (${productData.productId}) - €${productData.price}/${productData.billingPeriod}`);
    }

    log.info('\n🎉 Successfully seeded all products!');
    log.info(`📊 Total products: ${PRODUCTS.length}`);
    log.info('\n💰 Pricing Summary:');
    log.info('   Free: €0 (3 listings, 3 saved searches, 3 AI messages, 3 insights)');
    log.info('   Pro Monthly: €25 (20 listings/mo, 3 promo coupons/mo, 20 insights/mo, unlimited AI & searches)');
    log.info('   Pro Yearly: €200 (250 listings/year, 3 promo coupons/mo, 20 insights/mo, unlimited AI & searches)');
    log.info('   Enterprise: €1000/year (750 listings, 5 team members, 5 promo coupons, unlimited everything)');
    log.info('   Agency Agent: €0 (granted via agent registration code, 30 listings/month, unlimited AI & searches)');
    log.info('   Buyer Pro: €3/month (unlimited searches, instant alerts, early access, market insights)');

  } catch (error) {
    log.error('❌ Error seeding products:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    log.info('\n👋 Disconnected from MongoDB');
  }
}

// Only when run directly.
if (require.main === module || process.argv[1]?.endsWith('seedProducts.ts')) {
  seedProducts();
}
