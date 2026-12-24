/**
 * messaging: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as Conversation } from './infrastructure/models/Conversation';
export { default as Inquiry } from './infrastructure/models/Inquiry';
export { default as Message } from './infrastructure/models/Message';
