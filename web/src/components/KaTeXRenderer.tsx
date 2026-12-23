import React, { useMemo } from 'react';
import 'katex/dist/katex.min.css';
import { renderRichText } from '../lib/richText';

interface KaTeXRendererProps {
  content: string;
  className?: string;
}

export const KaTeXRenderer: React.FC<KaTeXRendererProps> = ({ content, className = '' }) => {
  const html = useMemo(() => renderRichText(content || ''), [content]);
  return <div className={`katex-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
};
