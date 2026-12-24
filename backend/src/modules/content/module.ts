/** content: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { contentJobs } from './application/contentJobs';
export { adminContentRouter, articleRouter, newsRouter } from './presentation/contentRoutes';
export {
  createContent,
  deleteContent,
  getAllContent,
  updateContent,
} from './presentation/siteContentController';
export { default as siteContentRoutes } from './presentation/siteContentRoutes';
export { default as testimonialRoutes } from './presentation/testimonialRoutes';
export {
  deleteTestimonialAdmin,
  listTestimonialsAdmin,
  updateTestimonialAdmin,
} from './presentation/testimonialAdminController';
