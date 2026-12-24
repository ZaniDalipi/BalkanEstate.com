/** analytics: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { runWeeklyStatsJobs } from './application/weeklyStatsJob';
export { default as analyticsRoutes } from './presentation/analyticsRoutes';
export { default as viewStatsRoutes } from './presentation/viewStatsRoutes';
