/** Photos for a listing, sent through the real routes into an in-memory bucket. */
jest.mock('@aws-sdk/client-s3', () => {
  class Command { constructor(public input: unknown) {} }
  return {
    S3Client: class { async send() { return {}; } },
    PutObjectCommand: Command, DeleteObjectsCommand: Command, CopyObjectCommand: Command, GetObjectCommand: Command,
  };
});
Object.assign(process.env, {
  R2_ACCOUNT_ID: 'acct', R2_ACCESS_KEY_ID: 'key', R2_SECRET_ACCESS_KEY: 'fixture',
  R2_BUCKET: 'media', R2_PRIVATE_BUCKET: 'media-private', R2_PUBLIC_URL: 'https://media.example.com',
});

import request from 'supertest';
import express, { Express } from 'express';
import sharp from 'sharp';
import Property from '../modules/properties/infrastructure/models/Property';
import User from '../modules/users/infrastructure/models/User';
import propertyRoutes from '../modules/properties/presentation/propertyRoutes';
import jwt from 'jsonwebtoken';
import { createMockUser } from './setup';

// Seeded once and used by every test; properties are cleared in afterEach below.
process.env.KEEP_TEST_DATA = 'true';

// Photos go to R2: the real resizing and naming run, only the S3 client is replaced.
jest.mock('../modules/geo/infrastructure/geocodingService', () => ({
  ...jest.requireActual('../modules/geo/infrastructure/geocodingService'),
  geocodeAddress: jest.fn().mockResolvedValue(null),
  geocodeProperty: jest.fn().mockResolvedValue({ lat: 42.6629, lng: 21.1655 }),
}));

jest.mock('@aws-sdk/client-s3', () => {
  class Command {
    constructor(public input: unknown) {}
  }
  return {
    S3Client: class { async send() { return {}; } },
    PutObjectCommand: Command,
    DeleteObjectsCommand: Command,
    CopyObjectCommand: Command,
    GetObjectCommand: Command,
  };
});

const MEDIA_URL = 'https://media.example.com';
Object.assign(process.env, {
  R2_ACCOUNT_ID: 'acct',
  R2_ACCESS_KEY_ID: 'key',
  R2_SECRET_ACCESS_KEY: 'secret',
  R2_BUCKET: 'media',
  R2_PUBLIC_URL: MEDIA_URL,
});

const photo = () => sharp({ create: { width: 64, height: 48, channels: 3, background: '#4a7' } }).jpeg().toBuffer();

describe('Property Image Upload', () => {
  let app: Express;
  let testUser: any;
  let authToken: string;

  beforeAll(async () => {
    // Setup Express app (MongoDB connection is handled by global setup.ts)
    app = express();
    app.use(express.json());
    app.use('/api/properties', propertyRoutes);

    // Create test user
    testUser = await User.create(createMockUser({
      email: 'test@example.com',
      phone: '+1234567890',
      role: 'private_seller',
      isSubscribed: false,
      subscriptionPlan: 'free',
      listingsCount: 0,
      totalListingsCreated: 0,
    }));

    // Generate auth token
    authToken = jwt.sign(
      { id: testUser._id, type: 'access' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );
  });

  afterEach(async () => {
    // Clean up properties after each test
    await Property.deleteMany({});
  });

  describe('POST /api/properties/upload-images', () => {
    it('should store the photos in R2', async () => {
      const response = await request(app)
        .post('/api/properties/upload-images')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('images', await photo(), 'test-image1.jpg')
        .attach('images', await photo(), 'test-image2.jpg');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('images');
      expect(Array.isArray(response.body.images)).toBe(true);
      expect(response.body.images.length).toBe(2);

      // Check that each uploaded image has the required fields
      response.body.images.forEach((img: any) => {
        expect(img).toHaveProperty('url');
        expect(img).toHaveProperty('publicId');
        expect(img).toHaveProperty('tag');
        expect(img.url).toContain(MEDIA_URL);
        expect(img.url).toContain(img.publicId);
      });
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .post('/api/properties/upload-images')
        .attach('images', await photo(), 'test-image.jpg');

      expect(response.status).toBe(401);
    });

    it('should fail when no images are provided', async () => {
      const response = await request(app)
        .post('/api/properties/upload-images')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('No files uploaded');
    });

    it('should upload images with propertyId for organized folder structure', async () => {
      // First create a property
      const property = await Property.create({
        sellerId: testUser._id,
        createdByName: testUser.name,
        createdByEmail: testUser.email,
        status: 'active',
        price: 150000,
        address: 'Test Street 123',
        city: 'Pristina',
        country: 'Kosovo',
        beds: 3,
        baths: 2,
        livingRooms: 1,
        sqft: 100,
        yearBuilt: 2020,
        parking: 1,
        description: 'Test property',
        imageUrl: 'https://example.com/image.jpg',
        images: [],
        lat: 42.6629,
        lng: 21.1655,
        propertyType: 'house',
        specialFeatures: [],
        materials: [],
      });

      const response = await request(app)
        .post(`/api/properties/${property._id}/upload-images`)
        .set('Authorization', `Bearer ${authToken}`)
        .attach('images', await photo(), 'test-image.jpg');

      expect(response.status).toBe(200);
      expect(response.body.images[0].publicId).toContain(`listings/${property._id}/photos/`);
    });
  });

  describe('POST /api/properties - Create Property with Images', () => {
    it('should create a property with user identification fields', async () => {
      const propertyData = {
        price: 200000,
        address: 'Main Street 456',
        city: 'Pristina',
        country: 'Kosovo',
        beds: 4,
        baths: 3,
        livingRooms: 2,
        sqft: 150,
        yearBuilt: 2021,
        parking: 2,
        description: 'Beautiful property with great views',
        imageUrl: 'https://media.example.com/test/test.jpg',
        images: [
          {
            url: 'https://media.example.com/test/test1.jpg',
            publicId: 'balkan-estate/properties/user-123/listing-456/img1',
            tag: 'exterior',
          },
        ],
        lat: 42.6629,
        lng: 21.1655,
        propertyType: 'house',
        specialFeatures: ['garage', 'garden'],
        materials: ['brick', 'wood'],
      };

      const response = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${authToken}`)
        .send(propertyData);

      expect(response.status).toBe(201);
      expect(response.body.property).toHaveProperty('_id');
      expect(response.body.property.sellerId._id).toBe(String(testUser._id));

      // Check user identification fields
      expect(response.body.property.createdByName).toBe(testUser.name);
      expect(response.body.property.createdByEmail).toBe(testUser.email);

      // Verify property was saved to database
      const savedProperty = await Property.findById(response.body.property._id);
      expect(savedProperty).toBeTruthy();
      expect(savedProperty!.createdByName).toBe(testUser.name);
      expect(savedProperty!.createdByEmail).toBe(testUser.email);
      expect(savedProperty!.images.length).toBe(1);
      expect(savedProperty!.images[0].url).toContain('https://media.example.com/');
      expect(savedProperty!.images[0].publicId).toBeTruthy();
    });

    it('should enforce listing limits for free tier users', async () => {
      // Create 3 properties (free tier limit)
      for (let i = 0; i < 3; i++) {
        await Property.create({
          sellerId: testUser._id,
          createdByName: testUser.name,
          createdByEmail: testUser.email,
          status: 'active',
          price: 100000 + i * 10000,
          address: `Test Street ${i}`,
          city: 'Pristina',
          country: 'Kosovo',
          beds: 2,
          baths: 1,
          livingRooms: 1,
          sqft: 80,
          yearBuilt: 2020,
          parking: 1,
          description: `Test property ${i}`,
          imageUrl: 'https://example.com/image.jpg',
          images: [],
          lat: 42.6629,
          lng: 21.1655,
          propertyType: 'apartment',
          specialFeatures: [],
          materials: [],
        });

      }

      // The counter the free plan is held to; creating a listing raises it.
      await User.updateOne({ _id: testUser._id }, { $set: { 'subscription.activeListingsCount': 3 } });

      // Try to create a 4th property
      const propertyData = {
        price: 250000,
        address: 'Test Street 4',
        city: 'Pristina',
        country: 'Kosovo',
        beds: 3,
        baths: 2,
        livingRooms: 1,
        sqft: 100,
        yearBuilt: 2021,
        parking: 1,
        description: 'Should fail due to limit',
        imageUrl: 'https://example.com/image.jpg',
        images: [{ url: 'https://example.com/image.jpg', tag: 'exterior' }],
        lat: 42.6629,
        lng: 21.1655,
        propertyType: 'house',
        specialFeatures: [],
        materials: [],
      };

      const response = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${authToken}`)
        .send(propertyData);

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('FREE_LISTING_LIMIT_REACHED');

      await User.updateOne({ _id: testUser._id }, { $set: { 'subscription.activeListingsCount': 0 } });
    });
  });

  describe('Integration: Full Property Creation Flow', () => {
    it('should complete full flow: upload images -> create property', async () => {
      // Step 1: Upload images
      const uploadResponse = await request(app)
        .post('/api/properties/upload-images')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('images', await photo(), 'exterior.jpg')
        .attach('images', await photo(), 'living-room.jpg');

      expect(uploadResponse.status).toBe(200);
      const uploadedImages = uploadResponse.body.images;

      // Step 2: Create property with uploaded images
      const propertyData = {
        price: 300000,
        address: 'Integration Test Street 1',
        city: 'Pristina',
        country: 'Kosovo',
        beds: 3,
        baths: 2,
        livingRooms: 1,
        sqft: 120,
        yearBuilt: 2022,
        parking: 2,
        description: 'Property created in integration test',
        imageUrl: uploadedImages[0].url,
        images: uploadedImages.map((img: any, index: number) => ({
          url: img.url,
          publicId: img.publicId,
          tag: index === 0 ? 'exterior' : 'living_room',
        })),
        lat: 42.6629,
        lng: 21.1655,
        propertyType: 'villa',
        specialFeatures: ['pool', 'garden'],
        materials: ['stone', 'glass'],
      };

      const createResponse = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${authToken}`)
        .send(propertyData);

      expect(createResponse.status).toBe(201);
      expect(createResponse.body.property.images.length).toBe(2);

      // Verify all images keep their stored URLs and ids
      createResponse.body.property.images.forEach((img: any) => {
        expect(img.url).toContain(MEDIA_URL);
        expect(img.url).toContain(img.publicId);
      });

      // Verify user identification
      expect(createResponse.body.property.createdByName).toBe(testUser.name);
      expect(createResponse.body.property.createdByEmail).toBe(testUser.email);
    });
  });
});
