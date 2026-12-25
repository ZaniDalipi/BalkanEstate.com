import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSiteContent, saveSiteContent, deleteSiteContent, setSiteContentActive } from '../../data/siteContentApi';
import { validateYouTubeUrl } from '@/src/shared/utils/validation';
import { messageOf } from '../../domain/errorMessage';
import { adminKeys } from '../../data/adminKeys';
import type { SiteContent, HowItWorksFormData } from '../../domain/siteContent';
import { emptyHowItWorksForm, formFromSiteContent, howItWorksSubmitData } from '../../domain/howItWorksContent';
import { useHowItWorksFormLists } from './useHowItWorksFormLists';
export type { Step, FAQ, SiteContent, HowItWorksFormData } from '../../domain/siteContent';

const NO_CONTENT: SiteContent[] = [];
const loadHowItWorks = async () => (await getSiteContent()).filter((item: SiteContent) => item.section === 'how-it-works');

/**
 * The how-it-works admin: the items (videos, guides, FAQs, features) by tab,
 * the add/edit form with its list editing, and save, delete and the active
 * switch. The list is a query and reloads after each change; the form is
 * its own state, so a reload never touches what is being typed.
 */
export function useHowItWorksManager() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: adminKeys.howItWorksContent(), queryFn: loadHowItWorks });
  const content = list.data ?? NO_CONTENT;
  const [actionError, setActionError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SiteContent | null>(null);
  // Validation error shown inside the form (the page-level error sits behind the modal).
  const [formError, setFormError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'video' | 'guide' | 'faq'>('all');

  const [formData, setFormData] = useState<HowItWorksFormData>(emptyHowItWorksForm(0));
  const lists = useHowItWorksFormLists(formData, setFormData);

  /** A change went through: its error line clears and the list reloads. */
  const changed = () => {
    setActionError(null);
    void queryClient.invalidateQueries({ queryKey: adminKeys.howItWorksContent() });
  };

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
      changed();
    } catch (err) {
      setFormError(messageOf(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;

    try {
      await deleteSiteContent(id);
      changed();
    } catch (err) {
      setActionError(messageOf(err));
    }
  };

  const handleToggleActive = async (item: SiteContent) => {
    try {
      await setSiteContentActive(item.id, !item.isActive);
      changed();
    } catch (err) {
      setActionError(messageOf(err));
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
    isLoading: list.isLoading,
    error: actionError ?? (list.isError ? messageOf(list.error) : null),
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
