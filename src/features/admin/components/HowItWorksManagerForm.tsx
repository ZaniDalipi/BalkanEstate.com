import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  PlusIcon,
  TrashIcon,
  ChevronUpIcon,
  ChevronDownIcon,
} from '@/constants';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import {
  type SiteContent,
  type Step,
  type FAQ,
  type HowItWorksFormData,
  SUBSECTIONS,
  CATEGORIES,
  ICON_OPTIONS,
  convertToYouTubeEmbedUrl,
  isYouTubeUrl,
} from './useHowItWorksManager';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

interface ContentTypeOption {
  id: string;
  label: string;
  icon: SoftIconName;
}

const CONTENT_TYPES: ContentTypeOption[] = [
  { id: 'video', label: 'Video Tutorial', icon: 'video' },
  { id: 'guide', label: 'Step-by-Step Guide', icon: 'clipboard' },
  { id: 'faq', label: 'FAQ Section', icon: 'chat' },
  { id: 'feature', label: 'Feature Highlight', icon: 'star' },
];

interface HowItWorksManagerFormProps {
  editingItem: SiteContent | null;
  formData: HowItWorksFormData;
  setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>>;
  /** Validation or save error, shown inside the form. */
  formError: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  addStep: () => void;
  updateStep: (index: number, field: keyof Step, value: any) => void;
  removeStep: (index: number) => void;
  moveStep: (index: number, direction: 'up' | 'down') => void;
  addFAQ: () => void;
  updateFAQ: (index: number, field: keyof FAQ, value: any) => void;
  removeFAQ: (index: number) => void;
  addFeature: () => void;
  updateFeature: (index: number, value: string) => void;
  removeFeature: (index: number) => void;
}

const HowItWorksManagerForm: React.FC<HowItWorksManagerFormProps> = ({
  editingItem,
  formData,
  setFormData,
  formError,
  onClose,
  onSubmit,
  addStep,
  updateStep,
  removeStep,
  moveStep,
  addFAQ,
  updateFAQ,
  removeFAQ,
  addFeature,
  updateFeature,
  removeFeature,
}) => {
  const { t } = useTranslation(['admin', 'common']);
  const { changed } = useChangedSinceOpen(formData);
  const { requestClose, question } = useAskBeforeClosing(changed, onClose);
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-semibold">
            {editingItem ? t('admin:howItWorks.editContent') : t('admin:howItWorks.addNewContent')}
          </h2>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-6">
          {/* Content Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('admin:howItWorks.contentType')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CONTENT_TYPES.map((type) => {
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, contentType: type.id as any }))}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                      formData.contentType === type.id
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <SoftIcon name={type.icon} className="w-8 h-8" />
                    <span className="text-sm font-medium">{t(`admin:lists.howItWorksContentTypes.${type.id}`, type.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:howItWorks.key')}
            </label>
            <input
              type="text"
              value={formData.key}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, key: e.target.value }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder={t('admin:ui.howItWorksManagerForm.eGGettingStartedCreate', 'e.g., getting-started-create-account')}
              required
            />
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:howItWorks.titleLabel')}
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder={t('admin:ui.howItWorksManagerForm.eGHowToCreate', 'e.g., How to Create an Account')}
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:howItWorks.description')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={2}
              placeholder={t('admin:ui.howItWorksManagerForm.briefDescriptionOfTheContent', 'Brief description of the content')}
            />
          </div>

          {/* Subsection & Category */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:howItWorks.section')}
              </label>
              <select
                value={formData.subsection}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, subsection: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {SUBSECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t(`admin:lists.howItWorksSubsections.${s.id}`, s.label)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:howItWorks.category')}
              </label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, category: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(`admin:lists.howItWorksCategories.${c.id}`, c.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Estimated Time & Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:howItWorks.estimatedTime')}
              </label>
              <input
                type="text"
                value={formData.estimatedTime}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, estimatedTime: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder={t('admin:ui.howItWorksManagerForm.eG5Mins', 'e.g., 5 mins')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('admin:howItWorks.difficulty')}
              </label>
              <select
                value={formData.difficulty}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, difficulty: e.target.value as any }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="easy">{t('admin:ui.howItWorksManagerForm.easy', 'Easy')}</option>
                <option value="medium">{t('admin:ui.howItWorksManagerForm.medium', 'Medium')}</option>
                <option value="advanced">{t('admin:ui.howItWorksManagerForm.advanced', 'Advanced')}</option>
              </select>
            </div>
          </div>

          {/* Order */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:howItWorks.displayOrder')}
            </label>
            <input
              type="number"
              value={formData.order}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, order: parseInt(e.target.value) }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              min={0}
            />
          </div>

          {/* Video Upload - Only for video type */}
          {formData.contentType === 'video' && (
            <>
              {/* Video URL / Embed URL input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('admin:ui.howItWorksManagerForm.youtubeUrlOrVideoUrl', 'YouTube URL or Video URL')}
                </label>
                <input
                  type="url"
                  value={formData.url === 'placeholder' ? '' : formData.url}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, url: e.target.value }))
                  }
                  onBlur={(e) => {
                    const converted = convertToYouTubeEmbedUrl(e.target.value);
                    if (converted !== e.target.value) {
                      setFormData((prev) => ({ ...prev, url: converted }));
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text');
                    if (isYouTubeUrl(pasted)) {
                      e.preventDefault();
                      setFormData((prev) => ({ ...prev, url: convertToYouTubeEmbedUrl(pasted) }));
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t('admin:ui.howItWorksManagerForm.pasteAYoutubeLinkIt', 'Paste a YouTube link — it will be auto-converted to embed format. Video files are not uploaded.')}
                </p>

                {formData.url && formData.url.includes('youtube.com/embed') && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    {t('admin:ui.howItWorksManagerForm.youtubeVideoDetectedEmbedUrl', 'YouTube video detected — embed URL ready')}
                  </p>
                )}
              </div>

              {/* Video preview */}
              {formData.url && formData.url !== 'placeholder' && (
                <div className="space-y-2">
                  {isYouTubeUrl(formData.url) && (
                    <div className="relative w-full rounded-lg overflow-hidden" style={{ paddingBottom: '56.25%' }}>
                      <iframe
                        className="absolute top-0 left-0 w-full h-full"
                        src={convertToYouTubeEmbedUrl(formData.url)}
                        title={t('admin:ui.howItWorksManagerForm.videoPreview', 'Video preview')}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              )}

            </>
          )}

          {/* Steps Editor - Only for guide type */}
          {formData.contentType === 'guide' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  {t('admin:ui.howItWorksManagerForm.steps', 'Steps (')}{formData.steps.length})
                </label>
                <button
                  type="button"
                  onClick={addStep}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t('admin:howItWorks.addStep')}
                </button>
              </div>

              <div className="space-y-4">
                {formData.steps.map((step, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gray-50 rounded-xl border border-gray-200"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="flex items-center gap-2">
                        <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                          {step.stepNumber}
                        </span>
                        <span className="font-medium text-gray-700">{t('admin:ui.howItWorksManagerForm.step', 'Step')} {step.stepNumber}</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveStep(index, 'up')}
                          disabled={index === 0}
                          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                        >
                          <ChevronUpIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(index, 'down')}
                          disabled={index === formData.steps.length - 1}
                          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                        >
                          <ChevronDownIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStep(index)}
                          className="p-1 text-red-500 hover:text-red-700"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => updateStep(index, 'title', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        placeholder={t('admin:ui.howItWorksManagerForm.stepTitle', 'Step title')}
                      />
                      <textarea
                        value={step.description}
                        onChange={(e) => updateStep(index, 'description', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        rows={2}
                        placeholder={t('admin:ui.howItWorksManagerForm.stepDescription', 'Step description')}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <select
                          value={step.icon || 'check'}
                          onChange={(e) => updateStep(index, 'icon', e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        >
                          {ICON_OPTIONS.map((icon) => (
                            <option key={icon.id} value={icon.id}>
                              {t(`admin:lists.howItWorksIcons.${icon.id}`, icon.label)}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={step.duration || ''}
                          onChange={(e) => updateStep(index, 'duration', e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          placeholder={t('admin:ui.howItWorksManagerForm.durationEG2Mins', 'Duration (e.g., 2 mins)')}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {formData.steps.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <SoftIcon name="clipboard" className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">{t('admin:howItWorks.noStepsAdded')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FAQ Editor - Only for faq type */}
          {formData.contentType === 'faq' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  {t('admin:ui.howItWorksManagerForm.faqs', 'FAQs (')}{formData.faqs.length})
                </label>
                <button
                  type="button"
                  onClick={addFAQ}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t('admin:howItWorks.addFaq')}
                </button>
              </div>

              <div className="space-y-4">
                {formData.faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="p-4 bg-gray-50 rounded-xl border border-gray-200"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-gray-700">{t('admin:ui.howItWorksManagerForm.question', 'Question')} {index + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeFAQ(index)}
                        className="p-1 text-red-500 hover:text-red-700"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => updateFAQ(index, 'question', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        placeholder={t('admin:ui.howItWorksManagerForm.question', 'Question')}
                      />
                      <textarea
                        value={faq.answer}
                        onChange={(e) => updateFAQ(index, 'answer', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                        rows={3}
                        placeholder={t('admin:ui.howItWorksManagerForm.answer', 'Answer')}
                      />
                    </div>
                  </div>
                ))}

                {formData.faqs.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <SoftIcon name="chat" className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">{t('admin:howItWorks.noFaqsAdded')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Features Editor - Only for feature type */}
          {formData.contentType === 'feature' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">
                  {t('admin:ui.howItWorksManagerForm.features', 'Features (')}{formData.features.length})
                </label>
                <button
                  type="button"
                  onClick={addFeature}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <PlusIcon className="w-4 h-4" />
                  {t('admin:howItWorks.addFeature')}
                </button>
              </div>

              <div className="space-y-2">
                {formData.features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={feature}
                      onChange={(e) => updateFeature(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder={t('admin:ui.howItWorksManagerForm.featureDescription', 'Feature description')}
                    />
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      className="p-2 text-red-500 hover:text-red-700"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {formData.features.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <p className="text-sm">{t('admin:howItWorks.noFeaturesAdded')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {formError && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={requestClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              {t('common:cancel')}
            </button>
            <button
              type="submit"
              disabled={
                !formData.key ||
                !formData.title ||
                (formData.contentType === 'video' && !formData.url) ||
                (formData.contentType === 'guide' && formData.steps.length === 0) ||
                (formData.contentType === 'faq' && formData.faqs.length === 0)
              }
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editingItem ? t('common:saveChanges') : t('admin:howItWorks.addContent')}
            </button>
          </div>
        </form>
      </div>
      {question}
    </div>
  );
};

export default HowItWorksManagerForm;
