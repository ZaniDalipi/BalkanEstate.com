import type React from 'react';
import { useState } from 'react';
import type { Product } from '../../domain/pricingProduct';
import { swapWithNeighbour } from '../../domain/pricingProduct';

/**
 * Editing a product's feature lines: adding one (trimmed), removing,
 * moving, editing one in place (Enter saves, Escape or an empty line
 * cancels) and inserting a placeholder into whichever line is being typed.
 */
export function useProductFeatureEditor(
  editingProduct: Product | null,
  setEditingProduct: React.Dispatch<React.SetStateAction<Product | null>>,
) {
  const [newFeature, setNewFeature] = useState('');
  const [editingFeatureIndex, setEditingFeatureIndex] = useState<number | null>(null);
  const [editingFeatureValue, setEditingFeatureValue] = useState('');

  const handleAddFeature = () => {
    if (!editingProduct || !newFeature.trim()) return;
    setEditingProduct({
      ...editingProduct,
      features: [...(editingProduct.features || []), newFeature.trim()],
    });
    setNewFeature('');
  };

  const handleRemoveFeature = (index: number) => {
    if (!editingProduct) return;
    const newFeatures = [...editingProduct.features];
    newFeatures.splice(index, 1);
    setEditingProduct({ ...editingProduct, features: newFeatures });
  };

  const handleMoveFeature = (index: number, direction: 'up' | 'down') => {
    if (!editingProduct) return;
    const moved = swapWithNeighbour(editingProduct.features, index, direction);
    if (!moved) return;
    setEditingProduct({ ...editingProduct, features: moved });
  };

  const insertPlaceholder = (placeholder: string) => {
    // Insert into the field that's currently being edited
    if (editingFeatureIndex !== null) {
      setEditingFeatureValue(prev => prev + placeholder);
    } else {
      setNewFeature(prev => prev + placeholder);
    }
  };

  const startEditingFeature = (index: number, value: string) => {
    setEditingFeatureIndex(index);
    setEditingFeatureValue(value);
  };

  const cancelEditingFeature = () => {
    setEditingFeatureIndex(null);
    setEditingFeatureValue('');
  };

  const saveEditingFeature = () => {
    if (editingFeatureIndex === null || !editingProduct) return;

    const trimmedValue = editingFeatureValue.trim();
    if (!trimmedValue) {
      // If empty, cancel editing
      cancelEditingFeature();
      return;
    }

    const newFeatures = [...editingProduct.features];
    newFeatures[editingFeatureIndex] = trimmedValue;
    setEditingProduct({ ...editingProduct, features: newFeatures });
    setEditingFeatureIndex(null);
    setEditingFeatureValue('');
  };

  const handleFeatureKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEditingFeature();
    } else if (e.key === 'Escape') {
      cancelEditingFeature();
    }
  };

  return {
    newFeature, setNewFeature, editingFeatureIndex, editingFeatureValue, setEditingFeatureValue,
    handleAddFeature, handleRemoveFeature, handleMoveFeature, insertPlaceholder,
    startEditingFeature, saveEditingFeature, cancelEditingFeature, handleFeatureKeyDown,
  };
}
