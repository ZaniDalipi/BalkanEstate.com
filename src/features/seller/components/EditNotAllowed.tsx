import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

const BUTTON = 'min-h-[44px] rounded-lg px-6 py-2 font-semibold transition-colors';

/** In place of the editor when the listing is not this person's, or nobody is signed in. */
const EditNotAllowed: React.FC<{ propertyId: string; signedIn: boolean }> = ({ propertyId, signedIn }) => {
  const { t } = useTranslation(['seller']);
  const { dispatch } = useAppContext();
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div role="alert" className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-neutral-900">
          {signedIn
            ? t('seller:editNotAllowed.title', 'You can’t edit this listing')
            : t('seller:editNotAllowed.signInTitle', 'Log in to edit this listing')}
        </h1>
        <p className="mt-2 text-neutral-600">
          {t('seller:editNotAllowed.message', 'Only the person who published a listing can change it.')}
        </p>
        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          {signedIn ? (
            <button type="button" onClick={() => navigate(paths.account('listings'))} className={`${BUTTON} bg-primary text-white hover:bg-primary-dark`}>
              {t('seller:editNotAllowed.myListings', 'My listings')}
            </button>
          ) : (
            <button type="button" onClick={() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } })} className={`${BUTTON} bg-primary text-white hover:bg-primary-dark`}>
              {t('seller:editNotAllowed.signIn', 'Log in')}
            </button>
          )}
          <button type="button" onClick={() => navigate(paths.property(propertyId))} className={`${BUTTON} bg-neutral-200 text-neutral-800 hover:bg-neutral-300`}>
            {t('seller:editNotAllowed.view', 'View listing')}
          </button>
        </div>
      </div>
    </main>
  );
};

export default EditNotAllowed;
