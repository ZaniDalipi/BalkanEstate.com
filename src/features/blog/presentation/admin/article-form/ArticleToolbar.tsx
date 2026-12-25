import React from 'react';
import { useTranslation } from 'react-i18next';
import ToolbarBtn from './ToolbarBtn';
import type { ArticleForm } from './useArticleForm';

/** The editing toolbar, or the source-mode bar while editing HTML. */
const ArticleToolbar: React.FC<{ f: ArticleForm }> = ({ f }) => {
  const { t } = useTranslation();
  const { htmlMode, toggleHtmlMode, execCmd, execBlock, saveSelection, inlineImageInputRef, inlineUploading, handleInlineImageUpload } = f;
  return (
    <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border border-neutral-200 rounded-xl flex flex-wrap items-center gap-0.5 px-2 py-1.5 mb-4 shadow-sm">
      {htmlMode ? (
        <div className="flex items-center gap-2 flex-1">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg border border-violet-200">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
            {t('admin:ui.articleManagerForm.htmlSourceMode', 'HTML Source Mode')}
          </span>
          <span className="text-xs text-slate-400">{t('admin:ui.articleManagerForm.pasteAFullHtmlPage', 'Paste a full HTML page — styles & layout are preserved')}</span>
          <div className="flex-1" />
          <ToolbarBtn title={t('admin:ui.articleManagerForm.switchToVisualEditor', 'Switch to Visual Editor')} onClick={toggleHtmlMode}>
            <span className="text-[9px] font-bold tracking-wide">{t('admin:ui.articleManagerForm.wysiwyg', 'WYSIWYG')}</span>
          </ToolbarBtn>
        </div>
      ) : (
        <>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.boldCtrlB', 'Bold (Ctrl+B)')} onClick={() => execCmd('bold')}>
        <strong>B</strong>
      </ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.italicCtrlI', 'Italic (Ctrl+I)')} onClick={() => execCmd('italic')}>
        <em>I</em>
      </ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.underlineCtrlU', 'Underline (Ctrl+U)')} onClick={() => execCmd('underline')}>
        <span className="underline">U</span>
      </ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.strikethrough', 'Strikethrough')} onClick={() => execCmd('strikeThrough')}>
        <span className="line-through">S</span>
      </ToolbarBtn>

      <div className="w-px h-5 bg-neutral-200 mx-1" />

      <ToolbarBtn title={t('admin:ui.articleManagerForm.heading1', 'Heading 1')} onClick={() => execBlock('h1')}>H1</ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.heading2', 'Heading 2')} onClick={() => execBlock('h2')}>H2</ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.heading3', 'Heading 3')} onClick={() => execBlock('h3')}>H3</ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.paragraph', 'Paragraph')} onClick={() => execBlock('p')}>P</ToolbarBtn>

      <div className="w-px h-5 bg-neutral-200 mx-1" />

      <ToolbarBtn title={t('admin:ui.articleManagerForm.bulletList', 'Bullet list')} onClick={() => execCmd('insertUnorderedList')}>
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M3 5a1 1 0 100-2 1 1 0 000 2zm3-1a1 1 0 011-1h10a1 1 0 110 2H7a1 1 0 01-1-1zm-3 6a1 1 0 100-2 1 1 0 000 2zm3-1a1 1 0 011-1h10a1 1 0 110 2H7a1 1 0 01-1-1zm-3 6a1 1 0 100-2 1 1 0 000 2zm3-1a1 1 0 011-1h10a1 1 0 110 2H7a1 1 0 01-1-1z" clipRule="evenodd" />
        </svg>
      </ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.numberedList', 'Numbered list')} onClick={() => execCmd('insertOrderedList')}>
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path d="M4 4h2v2H4V4zm0 4h2v2H4V8zm0 4h2v2H4v-2zm4-8h8v2H8V4zm0 4h8v2H8V8zm0 4h8v2H8v-2z" />
        </svg>
      </ToolbarBtn>
      <ToolbarBtn title={t('admin:ui.articleManagerForm.blockquote', 'Blockquote')} onClick={() => execBlock('blockquote')}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </ToolbarBtn>

      <div className="w-px h-5 bg-neutral-200 mx-1" />

      <ToolbarBtn
        title={t('admin:ui.articleManagerForm.insertLink', 'Insert link')}
        onClick={() => {
          const url = prompt('Enter URL:');
          if (url) execCmd('createLink', url);
        }}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      </ToolbarBtn>

      <ToolbarBtn
        title={t('admin:ui.articleManagerForm.insertImageFromFile', 'Insert image from file')}
        onClick={() => { saveSelection(); inlineImageInputRef.current?.click(); }}
        disabled={inlineUploading}
      >
        {inlineUploading ? (
          <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )}
      </ToolbarBtn>

      <ToolbarBtn title={t('admin:ui.articleManagerForm.horizontalRule', 'Horizontal rule')} onClick={() => execCmd('insertHorizontalRule')}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12h16" />
        </svg>
      </ToolbarBtn>

      <div className="w-px h-5 bg-neutral-200 mx-1" />

      <ToolbarBtn title={t('admin:ui.articleManagerForm.clearFormatting', 'Clear formatting')} onClick={() => execCmd('removeFormat')}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </ToolbarBtn>

      <div className="w-px h-5 bg-neutral-200 mx-1" />

      <ToolbarBtn title={t('admin:ui.articleManagerForm.switchToHtmlSourceMode', 'Switch to HTML source mode')} onClick={toggleHtmlMode}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      </ToolbarBtn>

      <input
        ref={inlineImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => e.target.files?.[0] && handleInlineImageUpload(e.target.files[0])}
      />
        </>
      )}
    </div>
  );
};

export default ArticleToolbar;
