import type { Request } from 'express';
import type { IAgency } from '../infrastructure/models/Agency';
import { agencyRoleOf, isManager, workScope } from '../../../shared/authorization';

/** Whose listings and leads this request may touch: managers the whole team's, members their own. */
export const ownWork = (req: Request): string[] => workScope(req.agency as IAgency, req.user?._id);
export const mayManage = (req: Request): boolean => isManager(agencyRoleOf(req.agency as IAgency, req.user?._id));

export const PROPERTY_SORTS = ['createdAt', 'updatedAt', 'price', 'views', 'saves', 'inquiries', 'title', 'status'] as const;
