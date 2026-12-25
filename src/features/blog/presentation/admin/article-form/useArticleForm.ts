import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminArticlesApi } from '../../../data/adminArticlesApi';
import type { ArticleStatus } from '../../../domain/article';
import {
  ARTICLE_COUNTRIES, articleFieldErrors, articlePayload, saveFailureMessage, withTag,
  type ArticleFieldErrors, type ArticleFields, type ArticleFormStart,
} from '../../../domain/articleForm';
import { convertToUploadableImage } from '@/shared/utils/imageConversion';
import { useArticleEditor } from './useArticleEditor';

const CLOSE_AFTER_SAVE_MS = 800;

/**
 * The article form: its fields, tags, country and cover, the body (see
 * useArticleEditor), the field checks and saving, which shows "Saved" and
 * closes the form shortly after.
 */
export function useArticleForm(articleId: string | null, start: ArticleFormStart, initialError: string, onClose: () => void) {
  const { t } = useTranslation();
  const [fields, setFields] = useState<ArticleFields>(start.fields);
  const [tagInput, setTagInput] = useState('');
  const [activeSection, setActiveSection] = useState<'write' | 'preview'>('write');
  const [loading, setLoading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(initialError);
  const [fieldErrors, setFieldErrors] = useState<ArticleFieldErrors>({});
  const editor = useArticleEditor(start, setError);

  const set = <K extends keyof ArticleFields>(key: K) => (value: ArticleFields[K]) => setFields(f => ({ ...f, [key]: value }));
  const setCoverImageUrl = set('coverImageUrl');
  const setCoverImagePublicId = set('coverImagePublicId');

  const handleCoverUpload = async (selected: File) => {
    try {
      setCoverUploading(true);
      // Convert HEIC/HEIF to JPEG so the cover image renders in browsers.
      const file = await convertToUploadableImage(selected);
      const data = await adminArticlesApi.uploadImage(file);
      setCoverImageUrl(data.url);
      setCoverImagePublicId(data.publicId || '');
    } catch {
      setError(t('admin:ui.articleManagerForm.coverImageUploadFailed', 'Cover image upload failed.'));
    } finally {
      setCoverUploading(false);
    }
  };

  const addTag = (raw: string) => {
    setFields(f => ({ ...f, tags: withTag(f.tags, raw) }));
    setTagInput('');
  };
  const removeTag = (tag: string) => setFields(f => ({ ...f, tags: f.tags.filter(x => x !== tag) }));
  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && fields.tags.length > 0) {
      removeTag(fields.tags[fields.tags.length - 1]);
    }
  };

  const handleCountryChange = (name: string) =>
    setFields(f => ({ ...f, country: name, countryCode: ARTICLE_COUNTRIES.find(c => c.name === name)?.code || '' }));

  const handleSubmit = async (submitStatus?: ArticleStatus) => {
    const content = editor.content();
    const errs = articleFieldErrors(fields, content);
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(t('admin:ui.articleManagerForm.pleaseFixTheHighlightedFields', 'Please fix the highlighted fields before saving.'));
      return;
    }

    setFieldErrors({});
    try {
      setLoading(true);
      setError('');
      await adminArticlesApi.save(articleId, articlePayload(fields, content, submitStatus || fields.status));
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, CLOSE_AFTER_SAVE_MS);
    } catch (err: unknown) {
      setError(saveFailureMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return {
    ...fields, ...editor,
    setTitle: set('title'), setExcerpt: set('excerpt'), setCategory: set('category'), setCoverImageUrl, setCoverImagePublicId,
    setCoverImageFit: set('coverImageFit'), setIsFeatured: set('isFeatured'),
    tagInput, setTagInput, addTag, removeTag, handleTagKeyDown, handleCountryChange, handleCoverUpload, coverUploading,
    activeSection, setActiveSection, loading, saveSuccess, error, fieldErrors, setFieldErrors, handleSubmit, articleId, onClose,
  };
}

export type ArticleForm = ReturnType<typeof useArticleForm>;
