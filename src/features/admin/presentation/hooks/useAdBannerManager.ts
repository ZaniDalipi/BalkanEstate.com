import { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAdBanners, uploadAdBannerImage, saveAdBanner, deleteAdBanner, setAdBannerActive } from '../../data/adBannerAdminApi';
import { adBannerKeys } from '../../data/adBannerKeys';
import type { AdBannerAdmin } from '@/src/features/promo';
import { messageOf } from '../../domain/errorMessage';
import {
  adBannerFormFrom, adBannerFormProblem, adBannerPayload, emptyAdBannerForm, type AdBannerFormData,
} from '../../domain/adBannerForm';
export { PLACEMENT_OPTIONS, PAGE_OPTIONS, normalizeUrl, type AdBannerFormData } from '../../domain/adBannerForm';

const NO_BANNERS: AdBannerAdmin[] = [];

/**
 * The ad banner screen: the banners (a query), the add/edit form with its
 * image upload, save, delete and on/off (each reloads the banners), and
 * the error line.
 */
export function useAdBannerManager() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: adBannerKeys.all(), queryFn: () => getAdBanners<AdBannerAdmin>() });
  const banners = list.data?.banners || NO_BANNERS;
  const [actionError, setActionError] = useState<string | null>(null);
  const [clearedLoadError, setClearedLoadError] = useState<unknown>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<AdBannerAdmin | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<AdBannerFormData>(emptyAdBannerForm());
  const fileInputRef = useRef<HTMLInputElement>(null);

  // A failed load shows its message until something clears the line.
  const loadError = list.error && list.error !== clearedLoadError ? messageOf(list.error) || null : null;
  const clearError = () => { setActionError(null); setClearedLoadError(list.error); };
  const reload = () => { void queryClient.invalidateQueries({ queryKey: adBannerKeys.all() }); };
  /** Runs an action; a failure puts its message on the error line. */
  const attempt = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (err) {
      setActionError(messageOf(err));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    clearError();
    await attempt(async () => {
      const fd = new FormData();
      fd.append('image', file);
      const response = await uploadAdBannerImage(fd);
      setFormData((prev) => ({ ...prev, imageUrl: response.url, imagePublicId: response.publicId }));
    });
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    const problem = adBannerFormProblem(formData);
    if (problem) {
      setActionError(problem);
      return;
    }

    setIsSaving(true);
    await attempt(async () => {
      await saveAdBanner(editingItem?.id, adBannerPayload(formData));
      setShowModal(false);
      setEditingItem(null);
      setFormData(emptyAdBannerForm(banners.length));
      reload();
    });
    setIsSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this ad banner? This cannot be undone.')) return;
    await attempt(async () => {
      await deleteAdBanner(id);
      reload();
    });
  };

  const handleToggleActive = (item: AdBannerAdmin) =>
    attempt(async () => {
      await setAdBannerActive(item.id, !item.isActive);
      reload();
    });

  const openForm = (item: AdBannerAdmin | null) => {
    setEditingItem(item);
    setFormData(item ? adBannerFormFrom(item) : emptyAdBannerForm(banners.length));
    clearError();
    setShowModal(true);
  };

  return {
    banners,
    isLoading: list.isLoading,
    error: actionError ?? loadError,
    showModal,
    setShowModal,
    editingItem,
    formData,
    setFormData,
    isUploading,
    isSaving,
    fileInputRef,
    handleFileUpload,
    handleSubmit,
    handleDelete,
    handleToggleActive,
    openAddModal: () => openForm(null),
    openEditModal: (item: AdBannerAdmin) => openForm(item),
  };
}
