import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The tags: chips that can be taken away, and the field that adds one. */
const ArticleTagsField: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { tags, removeTag, tagInput, setTagInput, handleTagKeyDown, addTag } = f;
  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t('admin:ui.articleManagerForm.tags', 'Tags')}</h3>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-[24px]">
        {tags.map(tag => (
          <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-slate-900 text-white text-xs rounded-full">
            #{tag}
            <button onClick={() => removeTag(tag)} className="hover:text-red-300 transition-colors leading-none">×</button>
          </span>
        ))}
      </div>
      <input
        type="text"
        value={tagInput}
        onChange={e => setTagInput(e.target.value)}
        onKeyDown={handleTagKeyDown}
        onBlur={() => tagInput.trim() && addTag(tagInput)}
        placeholder={t('admin:ui.articleManagerForm.typeTagPressEnter', 'Type tag, press Enter')}
        className="w-full text-sm border border-neutral-200 rounded-lg px-3 py-2 bg-white text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
      />
      <p className="text-[11px] text-slate-400 mt-1">{t('admin:ui.articleManagerForm.enterOrCommaToAdd', 'Enter or comma to add ·')} {20 - tags.length} remaining</p>
    </div>
  );
};

export default ArticleTagsField;
