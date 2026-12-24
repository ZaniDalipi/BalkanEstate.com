import React from 'react';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import SubmitShortcutHint from '@/src/shared/components/forms/SubmitShortcutHint';
import { handleFormEnterKey } from '@/src/shared/utils/formEnterKey';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { BusinessListingFormState } from '../../hooks/useBusinessListingForm';
import type { ListingFormVariant } from './listingFormVariant';
import ListingFormHeader from './ListingFormHeader';
import ListingFormError from './ListingFormError';
import ListingStatusCard from './ListingStatusCard';
import ListingTypeSection from './ListingTypeSection';
import LogoSection from './LogoSection';
import BannerSection from './BannerSection';
import BasicInfoSection from './BasicInfoSection';
import ContactSection from './ContactSection';
import LocationSection from './LocationSection';
import SocialSection from './SocialSection';
import LanguagesSection from './LanguagesSection';
import DetailsSection from './DetailsSection';
import ServiceAreasSection from './ServiceAreasSection';
import PricingSection from './PricingSection';
import HoursSection from './HoursSection';

interface BusinessListingFormProps {
  form: BusinessListingFormState;
  variant: ListingFormVariant;
  header: React.ComponentProps<typeof ListingFormHeader>;
  /** The edit form shows the listing's visibility first. */
  withStatus: boolean;
  /** The submit row (create: one button; edit: cancel and save). */
  actions: React.ReactNode;
}

/** The business listing form's page: every section, in order, and the submit row. */
const BusinessListingForm: React.FC<BusinessListingFormProps> = ({ form, variant, header, withStatus, actions }) => {
  const { fields, images, draft } = form;
  const idPrefix = variant.idPrefix;
  return (
    <div className="min-h-screen bg-neutral-50">
      <ListingFormHeader {...header} />
      <div className="max-w-2xl mx-auto px-4 py-6 -mt-4 relative z-10">
        {form.displayError && <ListingFormError message={form.displayError} onClose={form.clearErrors} />}

        <FormLeaveGuard dirty={form.isDirty} bypassRef={draft.stoppedRef} onDiscard={draft.finish} />
        <DraftRestoredNotice savedAt={draft.restoredAt} onDiscard={form.discardDraft} className="mb-6" />

        <form onSubmit={form.handleSubmit} className="space-y-6" onKeyDown={handleFormEnterKey}>
          {withStatus && <ListingStatusCard isActive={form.isActive} onToggle={() => form.setIsActive(!form.isActive)} />}
          <ListingTypeSection value={fields.listingType} onChange={fields.setListingType} ariaPressed={variant.typeAriaPressed} />
          <LogoSection logo={images.logo} isIndividual={fields.listingType === 'individual'} variant={variant} />
          <BannerSection banner={images.banner} variant={variant} />
          <BasicInfoSection form={form} idPrefix={idPrefix} />
          <ContactSection form={form} idPrefix={idPrefix} />
          <LocationSection form={form} idPrefix={idPrefix} />
          <SocialSection fields={fields} idPrefix={idPrefix} />
          <LanguagesSection fields={fields} />
          <DetailsSection fields={fields} idPrefix={idPrefix} />
          <ServiceAreasSection fields={fields} />
          <PricingSection fields={fields} />
          <HoursSection form={form} idPrefix={idPrefix} />
          <Animated variant="fadeInUp" delay={300}>{actions}</Animated>
          <SubmitShortcutHint className="mt-2" />
        </form>
      </div>
    </div>
  );
};

export default BusinessListingForm;
