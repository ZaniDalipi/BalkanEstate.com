import { useState } from 'react';
import { useUpdateEmailConfig, useSendTestEmail, usePreviewEmail, type EmailConfig } from './useEmailConfigData';
import { messageOf } from '../../domain/errorMessage';
import { emailEditForm } from '../../domain/emailTemplates';
import { useEmailNotify } from './useEmailNotify';

/**
 * The edit, preview and test windows of the email-templates admin: one
 * template is selected at a time, and opening a window closes the others.
 */
export function useEmailWindows() {
  const showNotification = useEmailNotify();
  const [selectedEmail, setSelectedEmail] = useState<EmailConfig | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [previewSubject, setPreviewSubject] = useState<string>('');
  const [testEmail, setTestEmail] = useState('');
  const [editForm, setEditForm] = useState<Partial<EmailConfig>>({});

  const updateMutation = useUpdateEmailConfig();
  const sendTestMutation = useSendTestEmail();
  const previewMutation = usePreviewEmail();

  const handleOpenEdit = (email: EmailConfig) => {
    // Close other modals first
    setIsTestModalOpen(false);
    setIsPreviewModalOpen(false);
    setSelectedEmail(email);
    setEditForm(emailEditForm(email));
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedEmail) return;

    try {
      await updateMutation.mutateAsync({
        key: selectedEmail.key,
        data: editForm,
      });
      showNotification({
        type: 'success',
        message: 'Email configuration updated successfully',
      });
      setIsEditModalOpen(false);
      setSelectedEmail(null);
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to update email configuration',
      });
    }
  };

  const handlePreview = async (email: EmailConfig) => {
    // Close other modals first
    setIsEditModalOpen(false);
    setIsTestModalOpen(false);
    setSelectedEmail(email);
    try {
      const result = await previewMutation.mutateAsync({
        key: email.key,
      });
      setPreviewHtml(result.html);
      setPreviewSubject(result.subject);
      setIsPreviewModalOpen(true);
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to generate preview',
      });
    }
  };

  const handleOpenTestModal = (email: EmailConfig) => {
    // Close other modals first
    setIsEditModalOpen(false);
    setIsPreviewModalOpen(false);
    setSelectedEmail(email);
    setTestEmail('');
    setIsTestModalOpen(true);
  };

  const handleSendTest = async () => {
    if (!selectedEmail || !testEmail) return;

    try {
      await sendTestMutation.mutateAsync({
        key: selectedEmail.key,
        testEmail,
      });
      showNotification({
        type: 'success',
        message: `Test email sent to ${testEmail}`,
      });
      setIsTestModalOpen(false);
      setSelectedEmail(null);
    } catch (err) {
      showNotification({
        type: 'error',
        message: messageOf(err) || 'Failed to send test email',
      });
    }
  };

  return {
    selectedEmail, setSelectedEmail,
    isEditModalOpen, setIsEditModalOpen,
    isPreviewModalOpen, setIsPreviewModalOpen,
    isTestModalOpen, setIsTestModalOpen,
    previewHtml, setPreviewHtml, previewSubject,
    testEmail, setTestEmail,
    editForm, setEditForm,
    updateMutation, sendTestMutation, previewMutation,
    handleOpenEdit, handleSaveEdit, handlePreview, handleOpenTestModal, handleSendTest,
  };
}
