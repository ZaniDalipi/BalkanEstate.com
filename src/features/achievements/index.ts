/**
 * achievements: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { addAgencyAchievement, addUserAchievement, deleteAgencyAchievement, deleteUserAchievement, getAgencyAchievements, getUserAchievements, updateAgencyAchievement, updateUserAchievement } from './data/achievementApi';
export { default as AchievementsSection, type Achievement } from './presentation/components/AchievementsSection';
