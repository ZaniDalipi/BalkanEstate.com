import React from 'react';
import type { Achievement } from '../../domain/achievement';
import { newestFirst } from '../../domain/achievementForm';
import { useAchievementForm } from './achievements/useAchievementForm';
import { AchievementsHeader } from './achievements/AchievementsHeader';
import { AchievementCard } from './achievements/AchievementCard';
import { AchievementsEmpty } from './achievements/AchievementsEmpty';
import { AchievementFormModal } from './achievements/AchievementFormModal';

export type { Achievement };

interface AchievementsSectionProps {
  achievements: Achievement[];
  isOwner?: boolean;
  onAdd?: (achievement: Omit<Achievement, 'id' | 'createdAt' | 'isVerified'>) => Promise<void>;
  onEdit?: (id: string, achievement: Partial<Achievement>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  entityType: 'agent' | 'agency';
  className?: string;
}

/**
 * An agent's or agency's awards, certifications and memberships as medals,
 * newest first. The owner adds, edits and deletes them in a dialog.
 */
const AchievementsSection: React.FC<AchievementsSectionProps> = ({
  achievements,
  isOwner = false,
  onAdd,
  onEdit,
  onDelete,
  entityType: _entityType,
  className = ''
}) => {
  const {
    form, showAddModal, editingAchievement, isSubmitting, deletingId,
    handleOpenAddModal, handleOpenEditModal, handleCloseModal, handleSubmit, handleDelete,
  } = useAchievementForm({ onAdd, onEdit, onDelete });
  const showAdd = isOwner && !!onAdd;

  const sortedAchievements = newestFirst(achievements);

  return (
    <div className={`${className}`}>
      {/* Section Header - Liquid Glass */}
      <AchievementsHeader showAdd={showAdd} onOpenAdd={handleOpenAddModal} />

      {/* Achievements Grid — medal badge style */}
      {sortedAchievements.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
          {sortedAchievements.map((achievement) => (
            <AchievementCard
              key={achievement.id}
              achievement={achievement}
              isOwner={isOwner}
              onEdit={onEdit ? handleOpenEditModal : undefined}
              onDelete={onDelete ? handleDelete : undefined}
              isDeleting={deletingId === achievement.id}
            />
          ))}
        </div>
      ) : (
        <AchievementsEmpty isOwner={isOwner} showAdd={showAdd} onOpenAdd={handleOpenAddModal} />
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <AchievementFormModal
          form={form}
          editingAchievement={editingAchievement}
          isSubmitting={isSubmitting}
          onClose={handleCloseModal}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
};

export default AchievementsSection;
