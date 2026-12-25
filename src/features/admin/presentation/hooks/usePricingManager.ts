/**
 * usePricingManager - Custom hook for PricingManager state and handlers
 *
 * Uses React Query hooks for reactive data management:
 * - Data auto-refreshes on window focus
 * - Optimistic updates for instant UI feedback
 * - Automatic cache invalidation after mutations
 */

import { useState } from 'react';
import { useProducts, useUpdateProduct, useToggleProductStatus, useToggleProductVisibility } from './admin-data/useProductAdmin';
import { useRefreshAdminData } from './admin-data/cacheInvalidation';
import type { Product } from '../../domain/pricingProduct';
import {
  clampedNumberInput, formatPlanPrice, planTierBadge, productForEditing, productUpdatePayload,
} from '../../domain/pricingProduct';
import { useProductFeatureEditor } from './useProductFeatureEditor';
import { useFlashMessages } from './useFlashMessages';

export function usePricingManager() {
  // Reactive data - auto-updates like StateFlow.collectAsState()
  const { data: products = [], isLoading, error, isRefetching } = useProducts();

  // Mutations with optimistic updates
  const updateProductMutation = useUpdateProduct();
  const toggleStatusMutation = useToggleProductStatus();
  const toggleVisibilityMutation = useToggleProductVisibility();
  const refreshAll = useRefreshAdminData();

  // Local UI state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [mutatingProductId, setMutatingProductId] = useState<string | null>(null);
  const { successMessage, flashSuccess } = useFlashMessages();
  const features = useProductFeatureEditor(editingProduct, setEditingProduct);

  // Derived state for mutation errors
  const mutationError =
    updateProductMutation.error ||
    toggleStatusMutation.error ||
    toggleVisibilityMutation.error;

  // Helper for validated number input
  const handleNumberChange = (
    field: keyof Product,
    value: string,
    min: number = 0,
    isFloat: boolean = false
  ) => {
    if (!editingProduct) return;
    const next = clampedNumberInput(value, min, isFloat);
    if (next === null) return;
    setEditingProduct({ ...editingProduct, [field]: next });
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(productForEditing(product));
    features.setNewFeature('');
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingProduct?.id) return;

    try {
      await updateProductMutation.mutateAsync({
        productId: editingProduct.id,
        data: productUpdatePayload(editingProduct),
      });

      setIsEditModalOpen(false);
      setEditingProduct(null);
      flashSuccess('Product updated successfully!');
    } catch {
      // Error is handled by mutation state
    }
  };

  const handleToggleStatus = async (product: Product) => {
    setMutatingProductId(product.id);
    try {
      const response = await toggleStatusMutation.mutateAsync(product.id);
      // Use the response to show accurate message
      const newStatus = response?.product?.isActive;
      flashSuccess(`Product ${newStatus ? 'activated' : 'deactivated'} successfully`);
    } catch {
      // Error removed
    } finally {
      setMutatingProductId(null);
    }
  };

  const handleToggleVisibility = async (product: Product) => {
    setMutatingProductId(product.id);
    try {
      const response = await toggleVisibilityMutation.mutateAsync(product.id);
      // Use the response to show accurate message
      const newVisibility = response?.product?.isVisible;
      flashSuccess(`Product is now ${newVisibility ? 'visible' : 'hidden'}`);
    } catch {
      // Error removed
    } finally {
      setMutatingProductId(null);
    }
  };

  return {
    // Data
    products,
    isLoading,
    error,
    isRefetching,
    mutationError,
    successMessage,

    // Edit modal state
    editingProduct,
    setEditingProduct,
    isEditModalOpen,
    setIsEditModalOpen,
    mutatingProductId,

    // Mutations
    updateProductMutation,

    // Handlers
    handleEdit,
    handleSave,
    handleToggleStatus,
    handleToggleVisibility,
    handleNumberChange,
    refreshAll,

    // Feature lines (newFeature, inline edit, add/remove/move, placeholders)
    ...features,

    // Helpers
    formatPrice: formatPlanPrice,
    getTierColor: planTierBadge,
  };
}
