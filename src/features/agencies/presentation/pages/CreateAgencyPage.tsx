import React from 'react';
import Footer from '@/components/shared/Footer';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { useCreateAgencyForm } from '../hooks/create/useCreateAgencyForm';
import CreateAgencyHero from '../components/create/CreateAgencyHero';
import CreateAgencyStepper from '../components/create/CreateAgencyStepper';
import CreateEligibilityWarning from '../components/create/CreateEligibilityWarning';
import BasicInfoStep from '../components/create/BasicInfoStep';
import LocationStep from '../components/create/LocationStep';
import ContactStep from '../components/create/ContactStep';
import ProfessionalDetailsCard from '../components/create/ProfessionalDetailsCard';
import BusinessHoursCard from '../components/create/BusinessHoursCard';
import CreateBenefitsCard from '../components/create/CreateBenefitsCard';
import CreateAgencyNav from '../components/create/CreateAgencyNav';

/** Create an agency in 4 steps; the answers then go to payment (or the confirmation). */
const CreateAgencyPage: React.FC = () => {
  const form = useCreateAgencyForm();
  const { currentStep, error, draft } = form;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* With unsent data, the guard asks whether to keep the draft first */}
      <FormLeaveGuard dirty={form.hasUnsavedChanges} bypassRef={form.continuingRef} onDiscard={form.discardOnLeave} />
      <CreateAgencyHero canSkipPayment={form.canSkipPayment} onBack={() => navigate(paths.account())} />
      <CreateAgencyStepper currentStep={currentStep} />
      {!form.agencyEligibility.allowed && (
        <CreateEligibilityWarning reason={form.agencyEligibility.reason} isUserAgent={form.isUserAgent} />
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}
        <DraftRestoredNotice savedAt={draft.restoredAt} onDiscard={form.discardDraft} className="mb-6" />

        <form onSubmit={form.handleSubmit} onKeyDown={form.onAgencyFormKeyDown}>
          {currentStep === 1 && <BasicInfoStep form={form} />}
          {currentStep === 2 && <LocationStep form={form} />}
          {currentStep === 3 && <ContactStep form={form} />}
          {currentStep === 4 && (
            <div className="space-y-6">
              <ProfessionalDetailsCard form={form} />
              <BusinessHoursCard form={form} />
              <CreateBenefitsCard />
            </div>
          )}
          <CreateAgencyNav form={form} />
          <SubmitShortcutHint className="mt-2" />
        </form>
      </div>

      <Footer />
    </div>
  );
};

export default CreateAgencyPage;
