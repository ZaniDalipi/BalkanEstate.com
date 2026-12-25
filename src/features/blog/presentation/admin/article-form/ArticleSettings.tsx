import React from 'react';
import { useTranslation } from 'react-i18next';
import { ARTICLE_CATEGORIES, ARTICLE_COUNTRIES } from '../../../domain/articleForm';
import type { ArticleForm } from './useArticleForm';

/** The sidebar's publishing state and featured switch, category and country. */
const ArticleSettings: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { status, isFeatured, setIsFeatured, category, setCategory, country, countryCode, handleCountryChange } = f;
  return (
    <>
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.publishing', 'Publishing')}</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700">{t('admin:ui.articleManagerForm.status', 'Status')}</span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
              {status === 'published' ? t('admin:ui.articleManagerForm.published', 'Published') : t('admin:ui.articleManagerForm.draft', 'Draft')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700">{t('admin:ui.articleManagerForm.featuredArticle', 'Featured article')}</span>
            <button
              onClick={() => setIsFeatured(!isFeatured)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${isFeatured ? 'bg-slate-900' : 'bg-neutral-300'}`}
            >
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow ${isFeatured ? 'translate-x-5' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.category', 'Category')}</h3>
        <div className="flex flex-wrap gap-1.5">
          {ARTICLE_CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setCategory(cat.value)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                category === cat.value
                  ? cat.color + ' ring-2 ring-offset-1 ring-slate-400'
                  : 'bg-white border border-neutral-200 text-slate-600 hover:border-neutral-300'
              }`}
            >
              {t(`admin:lists.articleCategories.${cat.value}`, cat.label)}
            </button>
          ))}
        </div>
      </div>

      {/* Country */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.country', 'Country')}</h3>
        <select
          value={country}
          onChange={e => handleCountryChange(e.target.value)}
          className="w-full text-sm border border-neutral-200 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
        >
          <option value="">{t('admin:ui.articleManagerForm.noSpecificCountry', '— No specific country —')}</option>
          {ARTICLE_COUNTRIES.map(c => (
            <option key={c.code} value={c.name}>{c.flag} {t(`common:countryByCode.${c.code}`, c.name)}</option>
          ))}
        </select>
        {countryCode && (
          <p className="text-[11px] text-slate-400 mt-1">{t('admin:ui.articleManagerForm.code', 'Code:')} <strong>{countryCode}</strong></p>
        )}
      </div>
    </>
  );
};

export default ArticleSettings;
