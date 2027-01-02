import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { socketLogger } from '../../../infrastructure/logging/logger';
import { encodeId } from '../../../shared/utils/idObfuscation';
import { ADMIN_ROOM, userRoom } from '../../../infrastructure/realtime/rooms';
import { isOnlyCounting, isPublicListing, ownerOf, publicListing, type ListingRecord } from '../domain/propertyEvents';

// Store the io instance for emitting from controllers
let ioInstance: Server | null = null;
let changeStreamActive = false;

/**
 * Property Socket Module
 *
 * Provides real-time property updates using:
 * 1. MongoDB Change Streams - for database-level changes (requires replica set)
 * 2. Manual emit functions - for controller-triggered events (always works)
 *
 * Events:
 * - property:created - New property listing added
 * - property:updated - Property details changed
 * - property:deleted - Property removed
 * - property:statusChanged - Property status changed (sold, available, etc.)
 *
 * NOTE: Change Streams require MongoDB replica set. If not available,
 * real-time updates still work via manual emit functions from controllers.
 */

export const setupPropertySocket = (io: Server) => {
  ioInstance = io;

  socketLogger.info('🏠 Property socket initialized');

  // Try to setup MongoDB Change Stream (optional - requires replica set)
  setupChangeStream();
};

/**
 * Setup MongoDB Change Stream to watch for property changes
 * This provides true real-time updates directly from MongoDB
 * NOTE: Requires MongoDB replica set - will fail gracefully on standalone
 */
const setupChangeStream = async () => {
  try {
    // Wait for MongoDB connection to be ready
    if (mongoose.connection.readyState !== 1) {
      mongoose.connection.once('connected', () => {
        initializeChangeStream();
      });
    } else {
      initializeChangeStream();
    }
  } catch (error) {
    socketLogger.warn('⚠️ Change streams not available. Using controller-triggered events only.');
  }
};

const initializeChangeStream = async () => {
  try {
    // Check if we're connected to a replica set
    const db = mongoose.connection.db;
    if (!db) {
      socketLogger.warn('⚠️ Database not ready for change streams');
      return;
    }

    // Try to get admin info to check replica set status
    try {
      const admin = db.admin();
      const serverStatus = await admin.serverStatus();

      // Check if replication is available
      if (!serverStatus.repl) {
        socketLogger.info('ℹ️ MongoDB running in standalone mode - Change Streams require replica set');
        socketLogger.info('ℹ️ Real-time updates will use controller-triggered events instead');
        return;
      }
    } catch {
      // Can't check server status - try anyway
    }

    const collection = mongoose.connection.collection('properties');

    // Watch for changes with full document on updates
    const changeStream = collection.watch(
      [
        {
          $match: {
            operationType: { $in: ['insert', 'update', 'replace', 'delete'] }
          }
        }
      ],
      {
        fullDocument: 'updateLookup'
      }
    );

    // Use async iterator pattern (more reliable)
    changeStreamActive = true;
    socketLogger.info('✅ Property MongoDB Change Stream active');

    // Handle changes using event emitter pattern
    changeStream.on('change', (change: PropertyChange) => {
      handlePropertyChange(change);
    });

    changeStream.on('error', (error: any) => {
      socketLogger.error('❌ Property change stream error:', error.message || error);
      changeStreamActive = false;

      // Don't retry if it's a "not replica set" error
      if (error.message?.includes('replica set') || error.code === 40573) {
        socketLogger.info('ℹ️ Change Streams not supported - using controller events only');
        return;
      }

      // Attempt to restart the change stream after a delay for other errors
      setTimeout(() => {
        socketLogger.info('🔄 Attempting to restart property change stream...');
        initializeChangeStream();
      }, 10000);
    });

    changeStream.on('close', () => {
      changeStreamActive = false;
      socketLogger.info('ℹ️ Property change stream closed');
    });

  } catch (error: any) {
    // Gracefully handle if change streams aren't supported
    const errorMessage = error?.message || String(error);

    if (errorMessage.includes('replica set') ||
        errorMessage.includes('not supported') ||
        errorMessage.includes('$changeStream') ||
        error?.code === 40573) {
      socketLogger.info('ℹ️ MongoDB Change Streams not available (requires replica set)');
      socketLogger.info('ℹ️ Real-time updates will use controller-triggered events');
    } else {
      socketLogger.warn('⚠️ Could not initialize change stream:', errorMessage);
    }
  }
};

/** Tells everybody what the public site shows anyway; about a hidden listing only its owner hears details. */
const announce = (event: 'property:created' | 'property:updated', propertyId: string, listing: ListingRecord): void => {
  if (!ioInstance) return;
  const timestamp = new Date().toISOString();
  const details = { propertyId, property: publicListing(listing), timestamp };
  if (isPublicListing(listing)) {
    ioInstance.emit(event, details);
    return;
  }
  const owner = ownerOf(listing);
  if (owner) ioInstance.to(userRoom(owner)).emit(event, details);
  // A listing taken offline has to leave other people's lists too; they learn only its id.
  if (event === 'property:updated') {
    const others = owner ? ioInstance.except(userRoom(owner)) : ioInstance;
    others.emit(event, { propertyId, timestamp });
  }
};

interface PropertyChange {
  operationType: string;
  fullDocument?: ListingRecord;
  documentKey?: { _id?: unknown };
  updateDescription?: { updatedFields?: Record<string, unknown> };
}

/** Handle property change events from the MongoDB Change Stream */
const handlePropertyChange = (change: PropertyChange) => {
  if (!ioInstance) return;
  const propertyId = String(change.documentKey?._id ?? '');
  const { operationType, fullDocument } = change;

  if (operationType === 'delete') {
    emitPropertyDeleted(propertyId);
  } else if (fullDocument && operationType === 'insert') {
    announce('property:created', propertyId, fullDocument);
  } else if (fullDocument && !isOnlyCounting(change.updateDescription?.updatedFields)) {
    announce('property:updated', propertyId, fullDocument);
  }
};

// ============================================================================
// MANUAL EMIT FUNCTIONS - Call these from controllers for immediate updates
// These work regardless of whether Change Streams are available
// ============================================================================

/**
 * Emit property created event
 * Call this from propertyController after successful creation
 */
export const emitPropertyCreated = (property: ListingRecord) => {
  announce('property:created', String(property._id), property);
};

/**
 * Emit property updated event
 * Call this from propertyController after successful update
 */
export const emitPropertyUpdated = (propertyId: string, property: ListingRecord) => {
  announce('property:updated', propertyId, property);
};

/**
 * Emit property deleted event
 * Call this from propertyController after successful deletion
 */
export const emitPropertyDeleted = (propertyId: string) => {
  if (!ioInstance) return;

  ioInstance.emit('property:deleted', {
    propertyId,
    timestamp: new Date().toISOString(),
  });
  socketLogger.info(`📤 [Controller] property:deleted for ${propertyId}`);
};

/**
 * Emit listing ingest progress event
 * Call this during listing source sync to show real-time progress
 */
export interface ListingIngestProgress {
  fetched: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  deferred?: number;
  done?: boolean;
  message?: string;
  reviewMode?: boolean;
  pendingReview?: number;
  currentItem?: { id: string; title?: string; url?: string };
  monthlyUsage?: { monthlyAllowance: number; remaining: number };
}

/** Only the feed's owner (or the staff, for a site feed) follows its import. */
export const emitListingIngestProgress = (sourceId: string, progress: ListingIngestProgress, ownerUserId?: unknown) => {
  if (!ioInstance) return;

  // The frontend stores sessions under the obfuscated (encoded) ID, which is
  // what the global Mongoose toJSON transform produces. Encode here so the
  // socket event's sourceId matches what the client registered.
  const encodedSourceId = encodeId(sourceId);

  ioInstance.to(ownerUserId ? userRoom(ownerUserId) : ADMIN_ROOM).emit('listing:ingestProgress', {
    sourceId: encodedSourceId,
    ...progress,
    timestamp: new Date().toISOString(),
  });
  socketLogger.info(`📤 [Ingest] progress for source ${sourceId}: processed=${progress.processed}/${progress.fetched}`);
};

/**
 * Check if change stream is active
 */
export const isChangeStreamActive = () => changeStreamActive;
