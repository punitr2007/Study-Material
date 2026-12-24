import React, { lazy, Suspense, useEffect, useState } from 'react';
import type { CatalogDocument } from '../types/catalog';
import { Download, ExternalLink, X } from 'lucide-react';
import { LoadState } from './LoadState';
import { Modal } from './Modal';

const KaTeXRenderer = lazy(() => import('./KaTeXRenderer').then((m) => ({ default: m.KaTeXRenderer })));

interface PdfViewerModalProps {
  document: CatalogDocument;
  onClose: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({ document, onClose }) => {
  const isMarkdown = /\.md$/i.test(document.preview_url);
  // Browsers cannot show slides or Word files in a frame, so Microsoft's public viewer renders them.
  const frameUrl = /\.(pptx|docx)$/i.test(document.preview_url)
    ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(document.download_url)}`
    : document.preview_url;
  const [isLoading, setIsLoading] = useState(!isMarkdown);

  return (
    <Modal label={document.title} onClose={onClose}>
      <div className="modal-header">
        <h2 className="modal-doc-title" title={document.title}>{document.title}</h2>
        <div className="modal-actions">
          <a href={document.preview_url} target="_blank" rel="noopener noreferrer" className="btn-icon" aria-label="Open in new tab" title="Open in new tab">
            <ExternalLink size={18} />
          </a>
          <a href={document.download_url} download={document.filename} target="_blank" rel="noopener noreferrer" className="btn-icon" aria-label="Download" title="Download">
            <Download size={18} />
          </a>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close preview">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className={`modal-body${isMarkdown ? ' is-reading' : ''}`}>
        {isMarkdown ? (
          <Suspense fallback={<LoadState what="document" />}>
            <MarkdownFile url={document.preview_url} />
          </Suspense>
        ) : (
          <>
            {isLoading && <LoadState what="document" />}
            <iframe src={frameUrl} title={document.title} className="pdf-iframe" allow="fullscreen" onLoad={() => setIsLoading(false)} />
          </>
        )}
      </div>
    </Modal>
  );
};

function MarkdownFile({ url }: { url: string }) {
  const [state, setState] = useState<{ text?: string; error?: string }>({});

  useEffect(() => {
    const request = new AbortController();
    fetch(url, { signal: request.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`The server returned ${res.status}`))))
      .then((text) => setState({ text }))
      .catch((err: Error) => err.name !== 'AbortError' && setState({ error: err.message }));
    return () => request.abort();
  }, [url]);

  return state.text === undefined ? <LoadState what="document" error={state.error} /> : <KaTeXRenderer content={state.text} />;
}
