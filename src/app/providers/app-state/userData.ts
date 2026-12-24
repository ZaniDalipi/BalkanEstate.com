import { getConversations } from '../../../features/messaging';
import { loadSavedLists } from '../../../features/saved';

/** What the sign-in loads for the user: both saved lists and the conversations. */
export const loadUserData = async () => {
  const [lists, conversations] = await Promise.all([loadSavedLists(), getConversations()]);
  return { ...lists, conversations };
};

export type UserData = Awaited<ReturnType<typeof loadUserData>>;
