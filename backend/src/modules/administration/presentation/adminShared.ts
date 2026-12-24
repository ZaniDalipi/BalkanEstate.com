import { Request } from 'express';
import { type ArchiveActor } from '../../properties';
import type { IUser } from '../../users/models';

/** The signed-in admin, as recorded on archived listings they remove. */
export const adminActor = (req: Request): ArchiveActor => {
  const admin = req.user as IUser | undefined;
  return { kind: 'admin', userId: admin ? String(admin._id) : undefined, name: admin?.name, email: admin?.email };
};
