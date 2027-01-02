import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminArticlesApi } from '../../../data/adminArticlesApi';
import type { ArticleFormStart } from '../../../domain/articleForm';
import { convertToUploadableImage } from '@/shared/utils/imageConversion';
import { sanitizeArticleHtml } from '@/src/shared/utils/sanitize';

/**
 * The article body: the visual editor (a contentEditable and the browser's
 * editing commands), HTML source mode, the preview's copy of the body, and
 * images uploaded into the text where the cursor was.
 */
export function useArticleEditor(start: ArticleFormStart, setError: (message: string) => void) {
  const { t } = useTranslation();
  const [htmlMode, setHtmlMode] = useState(start.htmlMode);
  const [htmlSource, setHtmlSource] = useState(start.htmlMode ? start.html : '');
  const [previewContent, setPreviewContent] = useState(start.htmlMode ? '' : start.html);
  const [inlineUploading, setInlineUploading] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  // The stored body goes into the visual editor once, when it first appears.
  const pendingContentRef = useRef<string | null>(start.htmlMode ? null : start.html);
  const attachEditor = useCallback((el: HTMLDivElement | null) => {
    editorRef.current = el;
    if (el && pendingContentRef.current !== null) {
      el.innerHTML = sanitizeArticleHtml(pendingContentRef.current);
      pendingContentRef.current = null;
    }
  }, []);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const execCmd = useCallback((cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
  }, []);

  const execBlock = useCallback((tag: string) => {
    editorRef.current?.focus();
    document.execCommand('formatBlock', false, tag);
  }, []);

  const handleEditorInput = () => {
    if (editorRef.current) {
      setPreviewContent(editorRef.current.innerHTML);
    }
  };

  const toggleHtmlMode = () => {
    if (!htmlMode) {
      setHtmlSource(editorRef.current?.innerHTML || '');
      setHtmlMode(true);
    } else {
      setHtmlMode(false);
      // The visual editor is not on screen in source mode, so this finds none.
      if (editorRef.current) {
        editorRef.current.innerHTML = sanitizeArticleHtml(htmlSource);
        setPreviewContent(htmlSource);
      }
    }
  };

  const handleInlineImageUpload = async (selected: File) => {
    // Capture the saved range immediately — it was saved when the toolbar button was clicked
    const savedRange = savedRangeRef.current ? savedRangeRef.current.cloneRange() : null;
    try {
      setInlineUploading(true);
      // Convert HEIC/HEIF to JPEG so the inserted image renders in browsers.
      const file = await convertToUploadableImage(selected);
      const data = await adminArticlesApi.uploadImage(file);

      // Restore focus + selection before inserting so execCommand works
      editorRef.current?.focus();
      const sel = window.getSelection();
      if (sel && savedRange) {
        sel.removeAllRanges();
        sel.addRange(savedRange);
      }
      document.execCommand('insertHTML', false, `<img src="${data.url}" alt="" style="max-width:100%;border-radius:8px;margin:12px 0;" />`);
      handleEditorInput();
    } catch {
      setError(t('admin:ui.articleManagerForm.inlineImageUploadFailed', 'Inline image upload failed.'));
    } finally {
      setInlineUploading(false);
      // Reset the file input so the same file can be re-selected
      if (inlineImageInputRef.current) inlineImageInputRef.current.value = '';
    }
  };

  /** The body to save: the source in source mode, else the editor's HTML. */
  const content = () => (htmlMode ? htmlSource : (editorRef.current?.innerHTML || ''));

  return {
    htmlMode, htmlSource, setHtmlSource, previewContent, inlineUploading, attachEditor, inlineImageInputRef,
    saveSelection, execCmd, execBlock, handleEditorInput, toggleHtmlMode, handleInlineImageUpload, content,
  };
}
