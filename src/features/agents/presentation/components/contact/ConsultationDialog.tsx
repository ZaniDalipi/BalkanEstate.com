import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ConsultationFormData } from '../../../domain/agentProfile';
import RequestDialog from './RequestDialog';

interface Props {
  form: ConsultationFormData;
  onChange: (form: ConsultationFormData) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

/** Asks the agent for a consultation: date, time, topic and notes. */
const ConsultationDialog: React.FC<Props> = ({ form, onChange, isSubmitting, onSubmit, onClose }) => {
  const { t } = useTranslation(['agents']);
  return (
    <RequestDialog title={t('profilePage.consultationModal.title')} onClose={onClose}>
      <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                      {t('profilePage.consultationModal.preferredDate')}
                  </label>
                  <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => onChange({ ...form, date: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[48px]"
                  />
              </div>
              <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                      {t('profilePage.consultationModal.preferredTime')}
                  </label>
                  <select
                      required
                      value={form.time}
                      onChange={(e) => onChange({ ...form, time: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[48px]"
                  >
                      <option value="">{t('profilePage.consultationModal.selectTime')}</option>
                      <option value="09:00">{t('agents:ui.agentContactActions.n0900Am', '09:00 AM')}</option>
                      <option value="10:00">{t('agents:ui.agentContactActions.n1000Am', '10:00 AM')}</option>
                      <option value="11:00">{t('agents:ui.agentContactActions.n1100Am', '11:00 AM')}</option>
                      <option value="12:00">{t('agents:ui.agentContactActions.n1200Pm', '12:00 PM')}</option>
                      <option value="13:00">{t('agents:ui.agentContactActions.n0100Pm', '01:00 PM')}</option>
                      <option value="14:00">{t('agents:ui.agentContactActions.n0200Pm', '02:00 PM')}</option>
                      <option value="15:00">{t('agents:ui.agentContactActions.n0300Pm', '03:00 PM')}</option>
                      <option value="16:00">{t('agents:ui.agentContactActions.n0400Pm', '04:00 PM')}</option>
                      <option value="17:00">{t('agents:ui.agentContactActions.n0500Pm', '05:00 PM')}</option>
                  </select>
              </div>
          </div>
          <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('profilePage.consultationModal.topic')}
              </label>
              <select
                  required
                  value={form.topic}
                  onChange={(e) => onChange({ ...form, topic: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                  <option value="">{t('profilePage.consultationModal.selectTopic')}</option>
                  <option value="buying">{t('profilePage.consultationModal.buyingProperty')}</option>
                  <option value="selling">{t('profilePage.consultationModal.sellingProperty')}</option>
                  <option value="investing">{t('profilePage.consultationModal.realEstateInvestment')}</option>
                  <option value="market">{t('profilePage.consultationModal.marketAnalysis')}</option>
                  <option value="other">{t('profilePage.consultationModal.other')}</option>
              </select>
          </div>
          <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {t('profilePage.consultationModal.additionalNotes')}
              </label>
              <textarea
                  value={form.notes}
                  onChange={(e) => onChange({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder={t('profilePage.consultationModal.whatToDiscuss')}
              />
          </div>
          <div className="flex gap-3 pt-4">
              <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
              >
                  {t('profilePage.consultationModal.cancel')}
              </button>
              <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                  {isSubmitting ? (
                      <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          {t('profilePage.consultationModal.scheduling')}
                      </>
                  ) : (
                      t('profilePage.consultationModal.scheduleConsultation')
                  )}
              </button>
          </div>
      </form>
    </RequestDialog>
  );
};

export default ConsultationDialog;
