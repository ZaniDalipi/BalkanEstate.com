import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Shows an article that is a complete, styled HTML page in a sandboxed frame
 * (no scripts) whose height follows its content.
 */
const HtmlPageRenderer: React.FC<{ content: string }> = ({ content }) => {
  const { t } = useTranslation();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const autoResize = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;
    iframe.style.height = '0px';
    const h = Math.max(doc.body?.scrollHeight ?? 0, doc.documentElement?.scrollHeight ?? 0);
    iframe.style.height = `${h + 32}px`;
  };

  return (
    <iframe
      ref={iframeRef}
      srcDoc={content}
      sandbox="allow-same-origin"
      className="w-full border-0"
      style={{ minHeight: '400px', display: 'block' }}
      onLoad={autoResize}
      title={t('blog:ui.articlePage.articleContent', 'Article content')}
    />
  );
};

export default HtmlPageRenderer;
