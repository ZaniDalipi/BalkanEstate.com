import { useState, useEffect } from 'react';
import { getSiteContent, saveSiteContent, deleteSiteContent, setSiteContentActive } from '../../data/siteContentApi';
import { validateYouTubeUrl } from '@/src/shared/utils/validation';
import { messageOf } from '../../domain/errorMessage';
import type { SiteContent, HowItWorksFormData } from '../../domain/siteContent';
import { emptyHowItWorksForm, formFromSiteContent, howItWorksSubmitData } from '../../domain/howItWorksContent';
import { useHowItWorksFormLists } from './useHowItWorksFormLists';
export type { Step, FAQ, SiteContent, HowItWorksFormData } from '../../domain/siteContent';

/**
 * The how-it-works admin: the items (videos, guides, FAQs, features) by tab,
 * the add/edit form with its list editing, and save, delete and the active
 * switch. The list loads in an effect and reloads after each change.
 */
export function useHowItWorksManager() {
  const [content, setContent] = useState<SiteContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SiteContent | null>(null);
  // Validation error shown inside the form (the page-level error sits behind the modal).
  const [formError, setFormError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'video' | 'guide' | 'faq'>('all');

  const [formData, setFormData] = useState<HowItWorksFormData>(emptyHowItWorksForm(0));
  const lists = useHowItWorksFormLists(formData, setFormData);

  const fetchContent = async () => {
    try {
      const data = await getSiteContent();
      setContent(data.filter((item: SiteContent) => item.section === 'how-it-works'));
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, []);

  const resetForm = () => {
    setFormError(null);
    setFormData(emptyHowItWorksForm(content.length));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Videos are YouTube links only — nothing is uploaded.
    if (formData.contentType === 'video') {
      const check = validateYouTubeUrl(formData.url);
      if (!check.isValid) {
        setFormError(check.error ?? 'Invalid link');
        return;
      }
    }

    try {
      await saveSiteContent(editingItem?.id, howItWorksSubmitData(formData));

      setShowModal(false);
      setEditingItem(null);
      resetForm();
      fetchContent();
    } catch (err) {
      setFormError(messageOf(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;

    try {
      await deleteSiteContent(id);
      fetchContent();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  const handleToggleActive = async (item: SiteContent) => {
    try {
      await setSiteContentActive(item.id, !item.isActive);
      fetchContent();
    } catch (err) {
      setError(messageOf(err));
    }
  };

  const openEditModal = (item: SiteContent) => {
    setEditingItem(item);
    setFormData(formFromSiteContent(item));
    setShowModal(true);
  };

  const openAddModal = () => {
    setEditingItem(null);
    resetForm();
    setShowModal(true);
  };

  const filteredContent = activeTab === 'all'
    ? content
    : content.filter(item => item.contentType === activeTab);

  return {
    // Data
    content,
    filteredContent,
    isLoading,
    error,
    activeTab,
    setActiveTab,

    // Modal state
    showModal,
    setShowModal,
    editingItem,
    formData,
    setFormData,
    formError,

    // Handlers
    handleSubmit,
    handleDelete,
    handleToggleActive,
    openEditModal,
    openAddModal,

    // Step, FAQ and feature management
    ...lists,
  };
}
