import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AiSearchQuery, ChatMessage, Property } from '@/src/shared/types/models';
import Modal from '@/src/shared/components/classic/Modal';
import AiSearch from '../ai/AiSearch';

/** The assistant in a dialog, opened from outside the search column. */
const AiChatModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  onApplyFilters: (query: AiSearchQuery) => void;
  history: ChatMessage[];
  onHistoryChange: (history: ChatMessage[]) => void;
}> = ({ isOpen, onClose, ...aiSearchProps }) => {
  const { t } = useTranslation(['search']);
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title={t('search:ai.title', 'AI Property Search')}>
      <div className="h-[70vh] flex flex-col">
        <AiSearch {...aiSearchProps} isMobile={true} />
      </div>
    </Modal>
  );
};

export default AiChatModal;
