// Measurement API Client
// Handles all measurement-related API requests

import { apiRequest } from '@/src/infrastructure/api/httpClient';

// API DTOs
export interface MeasurementPointDTO {
  lat: number;
  lng: number;
}

export interface MeasurementDTO {
  id: string;
  name: string;
  points: MeasurementPointDTO[];
  type: 'distance' | 'area';
  distance?: number;
  area?: number;
  perimeter?: number;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MeasurementsResponseDTO {
  success: boolean;
  measurements: MeasurementDTO[];
  count: number;
  maxAllowed: number;
  isPro: boolean;
}

export interface SaveMeasurementResponseDTO {
  success: boolean;
  measurement: MeasurementDTO;
  count: number;
  maxAllowed: number;
}

export interface UpdateMeasurementResponseDTO {
  success: boolean;
  measurement: MeasurementDTO;
}

export interface DeleteMeasurementResponseDTO {
  success: boolean;
  count: number;
}

export interface GetMeasurementResponseDTO {
  success: boolean;
  measurement: MeasurementDTO;
}

export interface CreateMeasurementRequestDTO {
  name: string;
  points: MeasurementPointDTO[];
  type: 'distance' | 'area';
  distance?: number;
  area?: number;
  perimeter?: number;
  address?: string;
  notes?: string;
}

export interface UpdateMeasurementRequestDTO {
  name?: string;
  address?: string;
  notes?: string;
}

/**
 * API Client for measurement operations
 */
export class MeasurementApiClient {
  private static instance: MeasurementApiClient;

  private constructor() {}

  static getInstance(): MeasurementApiClient {
    if (!MeasurementApiClient.instance) {
      MeasurementApiClient.instance = new MeasurementApiClient();
    }
    return MeasurementApiClient.instance;
  }

  /**
   * Get all measurements for the current user
   */
  async getMeasurements(): Promise<MeasurementsResponseDTO> {
    return apiRequest<MeasurementsResponseDTO>('/measurements', { requiresAuth: true });
  }

  /**
   * Get a single measurement by ID
   */
  async getMeasurementById(id: string): Promise<GetMeasurementResponseDTO> {
    return apiRequest<GetMeasurementResponseDTO>(`/measurements/${id}`, { requiresAuth: true });
  }

  /**
   * Save a new measurement
   */
  async saveMeasurement(data: CreateMeasurementRequestDTO): Promise<SaveMeasurementResponseDTO> {
    return apiRequest<SaveMeasurementResponseDTO>('/measurements', { requiresAuth: true, method: 'POST', body: data });
  }

  /**
   * Update a measurement
   */
  async updateMeasurement(id: string, data: UpdateMeasurementRequestDTO): Promise<UpdateMeasurementResponseDTO> {
    return apiRequest<UpdateMeasurementResponseDTO>(`/measurements/${id}`, { requiresAuth: true, method: 'PUT', body: data });
  }

  /**
   * Delete a measurement
   */
  async deleteMeasurement(id: string): Promise<DeleteMeasurementResponseDTO> {
    return apiRequest<DeleteMeasurementResponseDTO>(`/measurements/${id}`, { requiresAuth: true, method: 'DELETE' });
  }
}

// Export singleton instance
export const measurementApiClient = MeasurementApiClient.getInstance();
