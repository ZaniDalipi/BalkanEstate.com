/** One role to post as: its plan, what is left of its allowance, and a tick when chosen. */
import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { allowanceState, type RoleAllowance } from '../../../domain/roleAllowance';
import PlanBadge from './PlanBadge';
import ProRequiredNotice from './ProRequiredNotice';
import AllowanceMeter from './AllowanceMeter';

interface Props {
    icon: SoftIconName;
    label: string;
    allowance: RoleAllowance;
    isSelected: boolean;
    onSelect: () => void;
    agencyName?: string;
}

const RoleCard: React.FC<Props> = ({ icon, label, allowance, isSelected, onSelect, agencyName }) => {
    const { isLimitReached } = allowanceState(allowance);
    return (
        <button
            type="button"
            onClick={onSelect}
            disabled={isLimitReached}
            className={`
                relative p-4 rounded-xl text-left transition-all duration-300
                ${isSelected
                    ? 'glass-panel border-blue-300 shadow-lg shadow-blue-200/30'
                    : 'glass-panel-light hover:bg-gray-100'
                }
                ${isLimitReached ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
            `}
        >
            {isSelected && (
                <div className="absolute top-2 right-2">
                    <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                </div>
            )}

            <div className="flex items-start gap-3">
                <SoftIcon name={icon} className="w-10 h-10 flex-shrink-0" />
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-gray-800">{label}</h4>
                        <PlanBadge plan={allowance.plan} />
                    </div>

                    {agencyName && (
                        <p className="text-xs text-gray-400 mb-2">{agencyName}</p>
                    )}

                    {allowance.plan === 'none'
                        ? <ProRequiredNotice />
                        : <AllowanceMeter allowance={allowance} label={label} />}
                </div>
            </div>
        </button>
    );
};

export default RoleCard;
