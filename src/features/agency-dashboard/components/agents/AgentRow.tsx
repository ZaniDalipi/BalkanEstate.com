import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrashIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import UserAvatar from '@/components/shared/UserAvatar';
import type { DashboardAgent } from '../../types';
import { shortDate } from '../../utils/shortDate';

export const SkeletonRow: React.FC = () => (
  <tr className="animate-shimmer">
    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="w-9 h-9 bg-gray-200 rounded-full" /><div className="h-4 bg-gray-200 rounded w-24" /></div></td>
    <td className="px-4 py-3 hidden sm:table-cell"><div className="h-4 bg-gray-200 rounded w-10 mx-auto" /></td>
    <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 bg-gray-200 rounded w-10 mx-auto" /></td>
    <td className="px-4 py-3 hidden 2xl:table-cell"><div className="h-4 bg-gray-200 rounded w-20 mx-auto" /></td>
    <td className="px-4 py-3 hidden 2xl:table-cell"><div className="h-4 bg-gray-200 rounded w-16 mx-auto" /></td>
    <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 bg-gray-200 rounded w-20 mx-auto" /></td>
    <td className="px-4 py-3"><div className="h-5 bg-gray-200 rounded-full w-16" /></td>
    <td className="px-2 py-3" />
  </tr>
);

const statusStyles: Record<DashboardAgent['status'], string> = {
  active: 'bg-green-50 text-green-700',
  inactive: 'bg-gray-100 text-gray-600',
  pending: 'bg-amber-50 text-amber-700',
};

interface AgentRowProps {
  agent: DashboardAgent;
  isSelected: boolean;
  isRemoving: boolean;
  onSelect: () => void;
  onRemove?: () => void;
}

/** One person of the team. */
const AgentRow: React.FC<AgentRowProps> = ({ agent, isSelected, isRemoving, onSelect, onRemove }) => {
  const { t } = useTranslation(['agencyDashboard']);
  return (
    <tr
      onClick={onSelect}
      className={`cursor-pointer transition-colors hover:bg-indigo-50/50 ${
        isSelected ? 'bg-indigo-50' : ''
      }`}
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-indigo-50 flex-shrink-0">
            <UserAvatar
              src={agent.avatar || undefined}
              alt={agent.name}
              gender={agent.gender}
              seed={agent.userId || agent.name}
              avatarOptions={agent.avatarOptions}
              width={72}
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-medium text-gray-900 truncate max-w-[160px]">{agent.name}</span>
        </div>
      </td>
      <td className="px-4 py-3 text-center text-gray-700 hidden sm:table-cell">{agent.activeListings}</td>
      <td className="px-4 py-3 text-center text-gray-700 hidden md:table-cell">{agent.inquiriesHandled}</td>
      <td className="px-4 py-3 text-center hidden 2xl:table-cell">
        {agent.couponCode ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-violet-50 text-violet-700 rounded-md font-mono text-[11px]">
            <SoftIcon name="ticket" className="w-4 h-4 flex-shrink-0" />
            {agent.couponCode}
          </span>
        ) : (
          <span className="text-gray-300 text-xs">-</span>
        )}
      </td>
      <td className="px-4 py-3 text-center text-gray-500 hidden 2xl:table-cell">{agent.avgResponseTime}</td>
      <td className="px-4 py-3 text-center whitespace-nowrap text-gray-500 hidden lg:table-cell">{shortDate(agent.joinedAt)}</td>
      <td className="px-4 py-3 text-center">
        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${statusStyles[agent.status]}`}>
          {agent.status}
        </span>
      </td>
      <td className="px-2 py-1 text-right">
        {agent.canRemove && onRemove && (
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onRemove(); }}
            disabled={isRemoving}
            aria-label={t('agencyDashboard:agents.removeName', { name: agent.name, defaultValue: 'Remove {{name}}' })}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
          >
            <TrashIcon className="h-4 w-4 flex-shrink-0" />
            <span className="hidden sm:inline xl:hidden 2xl:inline">
              {isRemoving ? t('agencyDashboard:agents.removing', 'Removing…') : t('agencyDashboard:agents.remove', 'Remove')}
            </span>
          </button>
        )}
      </td>
    </tr>
  );
};

export default AgentRow;
