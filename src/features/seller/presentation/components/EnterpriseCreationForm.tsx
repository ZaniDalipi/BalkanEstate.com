import React from 'react';
import { AgencyCreationModal } from '@/src/features/agencies';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

import { useTranslation } from 'react-i18next';
import { dialogActions } from '@/src/app/store/dialogsStore';
interface EnterpriseCreationFormProps {
  isOpen: boolean;
  onClose: () => void;
}

const EnterpriseCreationForm: React.FC<EnterpriseCreationFormProps> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();

  const handleAgencyCreated = () => {
    onClose();
    dialogActions.showAlert({
        type: 'success',
        title: 'Congratulations!',
        message: t('seller:ui.enterpriseCreationForm.yourAgencyHasBeenCreated', 'Your agency has been created successfully. You now have a dedicated agency page.'),
      });
    navigate(paths.agencies());
  };


  return (
    <AgencyCreationModal
      isOpen={isOpen}
      onClose={onClose}
      onAgencyCreated={handleAgencyCreated}
    />
  );
};

export default EnterpriseCreationForm;
