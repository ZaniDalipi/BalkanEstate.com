import type React from 'react';
import type { Product } from '../../../data/productAdminApi';

/** What the product edit form and each of its sections receive. */
export interface PricingFormProps {
  editingProduct: Product;
  setEditingProduct: (product: Product | null) => void;
  onClose: () => void;
  onSave: () => void;
  isSaving: boolean;
  newFeature: string;
  setNewFeature: (value: string) => void;
  editingFeatureIndex: number | null;
  editingFeatureValue: string;
  setEditingFeatureValue: (value: string) => void;
  handleAddFeature: () => void;
  handleRemoveFeature: (index: number) => void;
  handleMoveFeature: (index: number, direction: 'up' | 'down') => void;
  handleNumberChange: (field: keyof Product, value: string, min?: number, isFloat?: boolean) => void;
  handleFeatureKeyDown: (e: React.KeyboardEvent) => void;
  insertPlaceholder: (placeholder: string) => void;
  startEditingFeature: (index: number, value: string) => void;
  saveEditingFeature: () => void;
}
