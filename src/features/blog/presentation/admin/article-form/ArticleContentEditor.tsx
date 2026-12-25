import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ArticleForm } from './useArticleForm';

/** The body: the visual editor, or the HTML source in source mode, with its field error. */
const ArticleContentEditor: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { htmlMode, htmlSource, setHtmlSource, fieldErrors, setFieldErrors, attachEditor, handleEditorInput, saveSelection } = f;
  return (
    <>
      {htmlMode ? (
        <>
          <textarea
            value={htmlSource}
            onChange={e => {
              setHtmlSource(e.target.value);
              if (fieldErrors.content) setFieldErrors(p => ({ ...p, content: undefined }));
            }}
            spellCheck={false}
            placeholder={t('admin:ui.articleManagerForm.pasteYourFullHtmlPage', 'Paste your full HTML page here — including <style> blocks, custom layouts, everything…')}
            className={`w-full min-h-[560px] font-mono text-[13px] leading-6 text-slate-700 bg-slate-950 border rounded-xl p-4 resize-y focus:outline-none focus:ring-2 placeholder:text-slate-600 ${fieldErrors.content ? 'border-red-400 focus:ring-red-400/40' : 'border-slate-700 focus:ring-violet-500/40'}`}
            style={{ colorScheme: 'dark' }}
          />
          {fieldErrors.content && (
            <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              {fieldErrors.content}
            </p>
          )}
        </>
      ) : (
        <>
          <div
            ref={attachEditor}
            contentEditable
            suppressContentEditableWarning
            onInput={() => { handleEditorInput(); if (fieldErrors.content) setFieldErrors(p => ({ ...p, content: undefined })); }}
            onMouseUp={saveSelection}
            onKeyUp={saveSelection}
            data-placeholder="Start writing your article…"
            className="min-h-[400px] text-slate-800 text-base leading-7 outline-none
                      [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:mb-3 [&_h1]:mt-6 [&_h1]:text-slate-900
                      [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-slate-900
                      [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-slate-900
                      [&_p]:mb-3
                      [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3
                      [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3
                      [&_li]:mb-1
                      [&_blockquote]:border-l-4 [&_blockquote]:border-blue-400 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-4
                      [&_a]:text-blue-600 [&_a]:underline
                      [&_hr]:border-neutral-200 [&_hr]:my-6
                      [&_img]:max-w-full [&_img]:rounded-xl [&_img]:my-4
                      [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono
                      [&_pre]:bg-slate-900 [&_pre]:text-green-300 [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre]:my-4
                      empty:before:content-[attr(data-placeholder)] empty:before:text-slate-300 empty:before:pointer-events-none"
          />
          {fieldErrors.content && (
            <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              {fieldErrors.content}
            </p>
          )}
        </>
      )}
    </>
  );
};

export default ArticleContentEditor;
