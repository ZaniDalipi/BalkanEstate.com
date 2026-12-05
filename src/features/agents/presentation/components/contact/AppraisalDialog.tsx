import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AppraisalFormData } from '../../../domain/agentProfile';
import RequestDialog from './RequestDialog';

interface Props {
  form: AppraisalFormData;
  onChange: (form: AppraisalFormData) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

/** Asks the agent to appraise a property: address, type and notes. */
const AppraisalDialog: React.FC<Props> = ({ form, onChange, isSubmitting, onSubmit, onClose }) => {
  const { t } = useTranslation(['agents']);
  return (
    <RequestDialog title={t('profilePage.appraisalModal.title')} onClose={onClose}>
      <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('profilePage.appraisalModal.propertyAddress')}
              </label>
              <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => onChange({ ...form, address: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t('profilePage.appraisalModal.enterAddress')}
              />
          </div>
          <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('profilePage.appraisalModal.propertyType')}
              </label>
              <select
                  required
                  value={form.propertyType}
                  onChange={(e) => onChange({ ...form, propertyType: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                  <option value="">{t('profilePage.appraisalModal.selectType')}</option>
                  <option value="apartment">{t('profilePage.appraisalModal.apartment')}</option>
                  <option value="house">{t('profilePage.appraisalModal.house')}</option>
                  <option value="villa">{t('profilePage.appraisalModal.villa')}</option>
                  <option value="land">{t('profilePage.appraisalModal.land')}</option>
                  <option value="commercial">{t('profilePage.appraisalModal.commercial')}</option>
                  <option value="other">{t('profilePage.appraisalModal.other')}</option>
              </select>
          </div>
          <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('profilePage.appraisalModal.additionalNotes')}
              </label>
              <textarea
                  value={form.notes}
                  onChange={(e) => onChange({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder={t('profilePage.appraisalModal.additionalInfo')}
              />
          </div>
          <div className="flex gap-3 pt-4">
              <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
              >
                  {t('profilePage.appraisalModal.cancel')}
              </button>
              <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl hover:from-green-600 hover:to-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                  {isSubmitting ? (
                      <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          {t('profilePage.appraisalModal.sending')}
                      </>
                  ) : (
                      t('profilePage.appraisalModal.submitRequest')
                  )}
              </button>
          </div>
      </form>
    </RequestDialog>
  );
};

export default AppraisalDialog;
