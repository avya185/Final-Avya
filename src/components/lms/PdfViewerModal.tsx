import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Loader2,
  AlertCircle,
  FileText,
  Maximize2,
} from 'lucide-react';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface PdfViewerModalProps {
  fileUrl: string;
  fileName: string;
  /** Render inline inside a course lesson instead of a full-screen dialog. */
  embedded?: boolean;
  onClose?: () => void;
}

function PdfViewerSurface({
  fileUrl,
  fileName,
  embedded = false,
  onClose,
  onExpand,
}: {
  fileUrl: string;
  fileName: string;
  embedded?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
}) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(embedded ? 640 : 760);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [error, setError] = useState<string | null>(null);

  const fileSource = useMemo(
    () => ({
      url: fileUrl,
      withCredentials: true,
    }),
    [fileUrl]
  );

  const prevUrlRef = useRef(fileUrl);
  useEffect(() => {
    if (prevUrlRef.current === fileUrl) return;
    prevUrlRef.current = fileUrl;
    setPageNum(1);
    setNumPages(0);
    setError(null);
  }, [fileUrl]);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const baseWidth = Math.max(240, Math.min(containerWidth - 32, embedded ? 740 : 860));
  const renderedWidth = Math.round(baseWidth * scale);

  return (
    <div
      className={
        embedded
          ? 'flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0b0f1e]'
          : 'mvx-no-tilt flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0b0f1e] shadow-2xl'
      }
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-3 sm:px-4 py-2.5 bg-slate-50 dark:bg-[#0f162a]">
        <div className="flex items-center gap-2 min-w-0">
          <FileText size={15} className="shrink-0 text-[#582090] dark:text-[#d8b4fe]" />
          <span className="truncate text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
            {fileName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {numPages > 0 && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-1.5 py-1 text-xs font-semibold tabular-nums">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded p-0.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1.5 text-slate-800 dark:text-slate-100">
                {pageNum} / {numPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= numPages}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                aria-label="Next page"
                className="rounded p-0.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-1.5 py-1 text-xs font-semibold tabular-nums">
            <button
              type="button"
              onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
              aria-label="Zoom out"
              className="rounded p-0.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut size={14} />
            </button>
            <span className="px-1 text-slate-700 dark:text-slate-200">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => Math.min(1.8, +(s + 0.15).toFixed(2)))}
              aria-label="Zoom in"
              className="rounded p-0.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn size={14} />
            </button>
          </div>

          <a
            href={fileUrl}
            download={fileName}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Download</span>
          </a>

          {embedded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full-screen PDF viewer"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-purple-200 dark:border-purple-400/35 bg-purple-50 dark:bg-purple-500/15 px-2.5 text-xs font-bold text-[#582090] dark:text-[#d8b4fe] hover:bg-purple-100 dark:hover:bg-purple-500/25 cursor-pointer"
            >
              <Maximize2 size={13} />
              <span className="hidden sm:inline">Expand</span>
            </button>
          )}

          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF preview"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Document Body */}
      <div
        ref={bodyRef}
        className={`overflow-auto bg-slate-100 dark:bg-slate-950 p-3 sm:p-4 flex justify-center ${
          embedded ? 'max-h-[460px]' : 'flex-1 items-start'
        }`}
      >
        {error ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-500/35 dark:bg-rose-950/35 p-6 text-center max-w-md my-8">
            <AlertCircle size={22} className="text-rose-600 dark:text-rose-300" />
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">{error}</p>
            <a
              href={fileUrl}
              download={fileName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#582090] px-4 py-2 text-xs font-bold text-white"
            >
              <Download size={13} />
              Download PDF
            </a>
          </div>
        ) : (
          <Document
            key={fileUrl}
            file={fileSource}
            suspense={false}
            onLoadSuccess={({ numPages: count }) => {
              setNumPages(count);
              setPageNum((curr) => Math.min(curr, Math.max(1, count)));
              setError(null);
            }}
            onLoadError={(err) => {
              console.error('[PdfViewerModal] react-pdf load error:', err);
              setError('Could not preview this PDF in the browser. You can still download it directly.');
            }}
            loading={
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Loader2 size={20} className="animate-spin text-[#582090] dark:text-[#d8b4fe]" />
                Loading PDF document...
              </div>
            }
            className="flex flex-col items-center"
          >
            <div className="overflow-hidden rounded border border-slate-300 dark:border-white/10 bg-white shadow-sm">
              <Page
                pageNumber={pageNum}
                width={renderedWidth}
                renderTextLayer
                renderAnnotationLayer
                loading={
                  <div className="flex h-64 w-64 items-center justify-center text-xs text-slate-500">
                    Rendering page {pageNum}...
                  </div>
                }
              />
            </div>
          </Document>
        )}
      </div>
    </div>
  );
}

export default function PdfViewerModal({
  fileUrl,
  fileName,
  embedded = false,
  onClose,
}: PdfViewerModalProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (embedded && !expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (embedded) setExpanded(false);
        else onClose?.();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [embedded, expanded, onClose]);

  if (embedded) {
    return (
      <>
        <PdfViewerSurface
          fileUrl={fileUrl}
          fileName={fileName}
          embedded
          onExpand={() => setExpanded(true)}
        />
        {expanded &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="mvx-modal-scrim fixed inset-0 z-[135] flex items-center justify-center p-3 sm:p-5"
              role="dialog"
              aria-modal="true"
              aria-label={`PDF Preview: ${fileName}`}
              onClick={(e) => {
                if (e.target === e.currentTarget) setExpanded(false);
              }}
            >
              <PdfViewerSurface
                fileUrl={fileUrl}
                fileName={fileName}
                onClose={() => setExpanded(false)}
              />
            </div>,
            document.body
          )}
      </>
    );
  }

  const modal = (
    <div
      className="mvx-modal-scrim fixed inset-0 z-[135] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`PDF Preview: ${fileName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <PdfViewerSurface fileUrl={fileUrl} fileName={fileName} onClose={onClose} />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null;
}
