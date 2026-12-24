/**
 * "Post listing as": a private seller always, an agent when registered as
 * one — each with what is left of its allowance. The rules live in
 * domain/roleAllowance; the card in ./roleSelector.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { User, UserRole } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { isRegisteredAgent, roleAllowance } from '../../domain/roleAllowance';
import RoleCard from './roleSelector/RoleCard';

interface RoleSelectorProps {
    currentUser: User;
    selectedRole: UserRole;
    onRoleSelect: (role: UserRole) => void;
}

const RoleSelector: React.FC<RoleSelectorProps> = ({ currentUser, selectedRole, onRoleSelect }) => {
    const { t } = useTranslation(['seller']);
    // Agency agents CAN post as private seller (individual listings outside agency)
    const isAgent = isRegisteredAgent(currentUser);

    return (
        <div className="glass-fieldset border-blue-200 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
                <h3 className="text-lg font-bold text-gray-800">{t('seller:roleSelector.title')}</h3>
                <div className="flex-1 glass-divider"></div>
            </div>

            <p className="text-sm text-gray-400 mb-4">
                {t('seller:roleSelector.description')}
            </p>

            <div className={`grid grid-cols-1 ${isAgent ? 'sm:grid-cols-2' : ''} gap-4`}>
                <RoleCard
                    icon="home"
                    label={t('seller:roleSelector.privateSeller')}
                    allowance={roleAllowance(currentUser, 'private_seller')}
                    isSelected={selectedRole === UserRole.PRIVATE_SELLER}
                    onSelect={() => onRoleSelect(UserRole.PRIVATE_SELLER)}
                />

                {isAgent && (
                    <RoleCard
                        icon="building"
                        label={t('seller:roleSelector.agent')}
                        allowance={roleAllowance(currentUser, 'agent')}
                        isSelected={selectedRole === UserRole.AGENT}
                        onSelect={() => onRoleSelect(UserRole.AGENT)}
                        agencyName={currentUser.agencyName}
                    />
                )}
            </div>

            {/* Info message for non-agents */}
            {!isAgent && (
                <div className="mt-4 p-3 glass-fieldset border-blue-200">
                    <div className="flex items-start gap-2">
                        <SoftIcon name="building" className="w-6 h-6 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-blue-600">
                                {t('seller:roleSelector.becomeAgent.title', 'Want to post as an agent?')}
                            </p>
                            <p className="text-xs text-blue-500/70 mt-0.5">
                                {t('seller:roleSelector.becomeAgent.description', 'You can register as a real estate agent from your Profile Settings to unlock agent features and higher listing limits.')}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RoleSelector;
