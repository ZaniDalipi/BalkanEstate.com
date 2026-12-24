import { IUser } from '../modules/users/models';

declare global {
  namespace Express {
    interface User extends IUser {}
  }
}

export {};
