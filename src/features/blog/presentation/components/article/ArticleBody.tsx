import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import DOMPurify from 'dompurify';
import { ARTICLE_HTML_POLICY, isFullHtmlPage } from '../../../domain/articleContent';
import HtmlPageRenderer from './HtmlPageRenderer';

/**
 * The article text. A complete HTML page is shown in a sandboxed frame;
 * anything else is sanitised (no scripts, no event handlers) and styled as prose.
 */
const ArticleBody: React.FC<{ content: string }> = ({ content }) => {
  const isHtmlPage = isFullHtmlPage(content);
  // Sanitise once per article — prevents XSS while keeping safe formatting.
  const sanitisedContent = useMemo(
    () => (!content || isHtmlPage ? '' : DOMPurify.sanitize(content, ARTICLE_HTML_POLICY)),
    [content, isHtmlPage],
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25 }}
      className={isHtmlPage ? 'w-full pb-16 overflow-hidden' : 'max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-16'}
    >
      {isHtmlPage ? (
        <HtmlPageRenderer content={content} />
      ) : (
        <div
          className="
            text-slate-800 text-base sm:text-[1.0625rem] leading-[1.85]
            [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h1]:mt-12 [&_h1]:mb-4 [&_h1]:tracking-tight
            [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:tracking-tight
            [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 [&_h3]:mt-7 [&_h3]:mb-2
            [&_p]:mb-5 [&_p]:leading-[1.85]
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-5 [&_ul]:space-y-1.5
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-5 [&_ol]:space-y-1.5
            [&_li]:leading-relaxed
            [&_blockquote]:border-l-4 [&_blockquote]:border-blue-400 [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-8 [&_blockquote]:bg-blue-50/60 [&_blockquote]:py-4 [&_blockquote]:pr-4 [&_blockquote]:rounded-r-xl [&_blockquote]:text-lg
            [&_a]:text-blue-600 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-blue-800
            [&_hr]:border-neutral-200 [&_hr]:my-10
            [&_img]:w-full [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-2xl [&_img]:my-8 [&_img]:shadow-lg [&_img]:object-cover
            [&_code]:bg-slate-100 [&_code]:text-slate-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono
            [&_pre]:bg-slate-900 [&_pre]:text-green-300 [&_pre]:p-5 [&_pre]:rounded-2xl [&_pre]:overflow-x-auto [&_pre]:my-8 [&_pre]:text-sm [&_pre]:leading-relaxed
            [&_strong]:font-semibold [&_strong]:text-slate-900
            [&_em]:text-slate-600
            [&_table]:w-full [&_table]:border-collapse [&_table]:my-8 [&_table]:text-sm
            [&_th]:bg-slate-100 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-left [&_th]:font-semibold [&_th]:border [&_th]:border-neutral-200
            [&_td]:px-4 [&_td]:py-2.5 [&_td]:border [&_td]:border-neutral-200
            [&_tr:nth-child(even)_td]:bg-slate-50
          "
          dangerouslySetInnerHTML={{ __html: sanitisedContent }}
        />
      )}
    </motion.div>
  );
};

export default ArticleBody;
