import { useState, useMemo, useEffect } from 'react';
import { useEmailConfigs, EmailConfig } from './useEmailConfigData';
import { groupEmailsByCategory } from '../../domain/emailTemplates';
import { useEmailTemplateActions } from './useEmailTemplateActions';
import { useEmailWindows } from './useEmailWindows';

export type { EmailConfig };

/**
 * The email-templates admin: the filtered list (search debounced), grouped by
 * category, plus the template actions and the edit, preview and test windows.
 */
export function useEmailManager() {
  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Debounce search input — only trigger a new API call 400ms after typing stops
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // React Query hooks
  const {
    data: emailData,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useEmailConfigs({
    category: selectedCategory !== 'all' ? selectedCategory : undefined,
    isActive: selectedStatus !== 'all' ? selectedStatus : undefined,
    search: debouncedQuery || undefined,
  });

  const windows = useEmailWindows();
  const actions = useEmailTemplateActions();

  const emails = useMemo(() => emailData?.configs || [], [emailData]);
  const categoryStats = emailData?.categoryStats || {};

  const filteredEmails = useMemo(() => {
    return emails;
  }, [emails]);

  const groupedEmails = useMemo(() => groupEmailsByCategory(filteredEmails), [filteredEmails]);

  return {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedStatus,
    setSelectedStatus,
    isLoading,
    error,
    refetch,
    isRefetching,
    filteredEmails,
    groupedEmails,
    categoryStats,
    ...windows,
    ...actions,
  };
}
