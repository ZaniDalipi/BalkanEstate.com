/**
 * The residence value lists the web app offers are the API contract's own
 * (`backend/src/contracts/residence.ts`), the lists the backend's schemas enforce.
 */
import { describe, expect, it } from 'vitest';
import * as contract from '@/backend/src/contracts/residence';
import * as types from '../domain/types';

describe('residence types come from the API contract', () => {
  it.each([
    'DEVELOPMENT_CATEGORIES', 'DEVELOPMENT_CONSTRUCTION_STATUSES', 'UNIT_AVAILABILITY_STATES', 'SPEC_CATEGORIES',
    'NEARBY_KINDS', 'TRAVEL_MODES', 'BUILDING_KINDS', 'ENTRANCE_KINDS', 'UNIT_FEATURES', 'UNIT_ORIENTATIONS',
    'UNIT_VIEWS', 'UNIT_TYPES', 'BUILDER_SOCIAL_NETWORKS', 'SCENE_VIEW_DIRECTIONS', 'UNIT_CURRENCY',
  ] as const)('%s is the contract list', (name) => {
    expect(types[name]).toBe(contract[name]);
  });
});
