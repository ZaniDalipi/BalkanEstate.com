import type React from 'react';
import type { FAQ, HowItWorksFormData, Step } from '../../domain/siteContent';
import { moveStepIn, newFaq, newStep, renumberSteps, reorderFaqs } from '../../domain/howItWorksContent';

/** Adding, editing, moving and removing a how-it-works item's steps, FAQs and features. */
export function useHowItWorksFormLists(
  formData: HowItWorksFormData,
  setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>>,
) {
  // Step management functions
  const addStep = () => {
    setFormData((prev) => ({ ...prev, steps: [...prev.steps, newStep(prev.steps)] }));
  };

  const updateStep = (index: number, field: keyof Step, value: Step[keyof Step]) => {
    setFormData((prev) => ({
      ...prev,
      steps: prev.steps.map((step, i) =>
        i === index ? { ...step, [field]: value } : step
      ),
    }));
  };

  const removeStep = (index: number) => {
    setFormData((prev) => ({ ...prev, steps: renumberSteps(prev.steps.filter((_, i) => i !== index)) }));
  };

  // Computed from the steps as rendered, as before (not from the queued state).
  const moveStep = (index: number, direction: 'up' | 'down') => {
    const moved = moveStepIn(formData.steps, index, direction);
    if (!moved) return;
    setFormData((prev) => ({ ...prev, steps: moved }));
  };

  // FAQ management functions
  const addFAQ = () => {
    setFormData((prev) => ({ ...prev, faqs: [...prev.faqs, newFaq(prev.faqs)] }));
  };

  const updateFAQ = (index: number, field: keyof FAQ, value: FAQ[keyof FAQ]) => {
    setFormData((prev) => ({
      ...prev,
      faqs: prev.faqs.map((faq, i) =>
        i === index ? { ...faq, [field]: value } : faq
      ),
    }));
  };

  const removeFAQ = (index: number) => {
    setFormData((prev) => ({ ...prev, faqs: reorderFaqs(prev.faqs.filter((_, i) => i !== index)) }));
  };

  // Feature management functions
  const addFeature = () => {
    setFormData((prev) => ({ ...prev, features: [...prev.features, ''] }));
  };

  const updateFeature = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.map((f, i) => (i === index ? value : f)),
    }));
  };

  const removeFeature = (index: number) => {
    setFormData((prev) => ({ ...prev, features: prev.features.filter((_, i) => i !== index) }));
  };

  return { addStep, updateStep, removeStep, moveStep, addFAQ, updateFAQ, removeFAQ, addFeature, updateFeature, removeFeature };
}
