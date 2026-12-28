import { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Loader2, FileText } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PdfPageCanvas({ pdfDoc, pageNumber }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = canvasRef.current.parentElement?.clientWidth || 720;
        const targetWidth = Math.min(containerWidth - 16, 820);
        const scale = (targetWidth / baseViewport.width) * Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${Math.round(targetWidth)}px`;
        canvas.style.height = `${Math.round((targetWidth / baseViewport.width) * baseViewport.height)}px`;

        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled render tasks
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      if (renderTask?.cancel) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber]);

  return (
    <div className="flex flex-col items-center">
      <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>
      <span className="mt-1.5 text-[11px] font-semibold text-gray-400">
        Page {pageNumber} of {pdfDoc.numPages}
      </span>
    </div>
  );
}

export default function FreeSampleModal({ title, pageCount, sampleUrl, onClose }) {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setPdfDoc(null);

    const loadPdf = async () => {
      try {
        const res = await fetch(sampleUrl);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const buffer = await res.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const doc = await loadingTask.promise;
        if (!active) return;
        setPdfDoc(doc);
      } catch {
        if (!active) return;
        setError('Could not render sample preview inline. Use "Open PDF" above to view it directly.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPdf();
    return () => {
      active = false;
    };
  }, [sampleUrl]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-6 backdrop-blur-sm">
      <div className="relative flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-purple-100 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-lg font-bold text-brand-navy truncate">
              Free Sample — {title}
            </h3>
            {(pdfDoc?.numPages || pageCount) > 0 && (
              <p className="text-xs text-gray-500">
                {pdfDoc?.numPages || pageCount} sample pages
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={sampleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-purpleLight px-3.5 py-1.5 text-xs font-bold text-brand-purple hover:bg-brand-purple hover:text-white transition"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open PDF
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sample viewer"
              className="rounded-full p-2 text-gray-500 hover:bg-purple-50 hover:text-brand-navy"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-brand-bg p-3 sm:p-6 space-y-5">
          {loading && (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-brand-purple">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm font-semibold text-gray-600">Loading sample pages...</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center px-4">
              <FileText className="h-10 w-10 text-brand-purple" />
              <p className="text-sm font-semibold text-gray-700 max-w-md">{error}</p>
              <a
                href={sampleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary px-5 py-2.5 text-sm"
              >
                <ExternalLink className="h-4 w-4" /> Open Sample PDF
              </a>
            </div>
          )}

          {!loading && !error && pdfDoc && (
            <div className="space-y-5">
              {Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1).map((pageNum) => (
                <PdfPageCanvas key={pageNum} pdfDoc={pdfDoc} pageNumber={pageNum} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
