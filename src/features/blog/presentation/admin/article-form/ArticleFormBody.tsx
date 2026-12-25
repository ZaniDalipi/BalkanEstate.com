import React from 'react';
import type { ArticleFormStart } from '../../../domain/articleForm';
import { useArticleForm } from './useArticleForm';
import ArticleTopBar from './ArticleTopBar';
import ArticleCoverPicker from './ArticleCoverPicker';
import ArticleTitleFields from './ArticleTitleFields';
import ArticleToolbar from './ArticleToolbar';
import ArticleContentEditor from './ArticleContentEditor';
import ArticlePreview from './ArticlePreview';
import ArticleActionBar from './ArticleActionBar';
import ArticleSettings from './ArticleSettings';
import ArticleTagsField from './ArticleTagsField';
import ArticleCoverSettings from './ArticleCoverSettings';

interface Props {
  articleId: string | null;
  start: ArticleFormStart;
  loadError: string;
  onClose: () => void;
}

/** The editor's layout: top bar, the write or preview pane, the action bar and the settings sidebar. */
const ArticleFormBody: React.FC<Props> = ({ articleId, start, loadError, onClose }) => {
  const f = useArticleForm(articleId, start, loadError, onClose);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex flex-col">
      <ArticleTopBar f={f} />
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto bg-white">
          {f.activeSection === 'write' ? (
            <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
              <ArticleCoverPicker f={f} />
              <ArticleTitleFields f={f} />
              <div className="border-t border-neutral-100 mb-6" />
              <ArticleToolbar f={f} />
              <ArticleContentEditor f={f} />
            </div>
          ) : (
            <ArticlePreview f={f} />
          )}
        </div>
        <ArticleActionBar f={f} />
        </div>
        <aside className="hidden lg:flex flex-col w-72 bg-slate-50 border-l border-neutral-200 overflow-y-auto flex-shrink-0">
          <div className="p-5 space-y-6">
            <ArticleSettings f={f} />
            <ArticleTagsField f={f} />
            <ArticleCoverSettings f={f} />
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ArticleFormBody;
