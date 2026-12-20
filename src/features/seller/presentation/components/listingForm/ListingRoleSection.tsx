/** Who the seller lists as: a placeholder while the user loads, then the role picker. */
import React from 'react';
import RoleSelector from '../RoleSelector';
import type { ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'currentUser' | 'isAuthenticating' | 'isLoadingUserData' | 'selectedRole' | 'setSelectedRole'>;

const ListingRoleSection: React.FC<Props> = ({ currentUser, isAuthenticating, isLoadingUserData, selectedRole, setSelectedRole }) => {
    if (isAuthenticating || isLoadingUserData) {
        return (
            <div className="glass-fieldset p-6 mb-6" aria-busy="true">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="h-4 bg-gray-100/60 rounded w-2/3 mb-4"></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="h-32 bg-gray-100/60 rounded-lg"></div>
                    <div className="h-32 bg-gray-100/60 rounded-lg"></div>
                </div>
            </div>
        );
    }
    if (!currentUser) return null;
    return (
        <RoleSelector
            currentUser={currentUser}
            selectedRole={selectedRole}
            onRoleSelect={setSelectedRole}
        />
    );
};

export default ListingRoleSection;
