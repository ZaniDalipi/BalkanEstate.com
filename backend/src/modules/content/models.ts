/**
 * content: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as Article } from './infrastructure/models/Article';
export { default as SiteContent } from './infrastructure/models/SiteContent';
export { default as Testimonial } from './infrastructure/models/Testimonial';
