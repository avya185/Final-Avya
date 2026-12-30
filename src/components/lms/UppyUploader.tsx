import React, { useEffect, useRef, useState } from 'react';
import Uppy, { type UppyFile } from '@uppy/core';
import Dashboard from '@uppy/react/dashboard';
import '@uppy/core/css/style.min.css';
import '@uppy/dashboard/css/style.min.css';

export const ALLOWED_LMS_EXTENSIONS = [
  '.pdf',
  '.py',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.md',
  '.txt',
  '.zip',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
];

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

interface UppyUploaderProps {
  disabled?: boolean;
  theme?: 'light' | 'dark';
  resetKey?: string | number;
  onFileReady: (payload: { fileName: string; fileDataUrl: string }) => void;
  onFileClear: () => void;
  onError: (message: string) => void;
}

export default function UppyUploader({
  disabled = false,
  theme = 'light',
  resetKey = 0,
  onFileReady,
  onFileClear,
  onError,
}: UppyUploaderProps) {
  const [uppy, setUppy] = useState<Uppy | null>(null);
  const readyRef = useRef(onFileReady);
  const clearRef = useRef(onFileClear);
  const errorRef = useRef(onError);
  const mountedResetRef = useRef(resetKey);

  useEffect(() => {
    readyRef.current = onFileReady;
    clearRef.current = onFileClear;
    errorRef.current = onError;
  }, [onFileReady, onFileClear, onError]);

  useEffect(() => {
    const instance = new Uppy({
      id: 'mvx-assignment-uploader',
      autoProceed: false,
      allowMultipleUploadBatches: true,
      restrictions: {
        maxFileSize: MAX_FILE_BYTES,
        maxNumberOfFiles: 1,
        allowedFileTypes: ALLOWED_LMS_EXTENSIONS,
      },
    });

    const handleAdded = (file: UppyFile<Record<string, unknown>, Record<string, unknown>>) => {
      const raw = file.data as Blob | File | undefined;
      if (!raw) {
        errorRef.current('Could not access the selected file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          readyRef.current({
            fileName: file.name || 'submission-file',
            fileDataUrl: reader.result,
          });
        }
      };
      reader.onerror = () => {
        errorRef.current('Could not read the selected file.');
      };
      reader.readAsDataURL(raw);
    };

    const handleRemoved = () => {
      if (instance.getFiles().length === 0) {
        clearRef.current();
      }
    };

    const handleRestrictionFailed = (
      file: UppyFile<Record<string, unknown>, Record<string, unknown>> | undefined,
      err: Error
    ) => {
      const label = file?.name ? ` (${file.name})` : '';
      errorRef.current(
        err?.message
          ? `${err.message}${label}`
          : `Invalid file${label}. Allowed: PDF, ZIP, source code, or image up to 2 MB.`
      );
    };

    instance.on('file-added', handleAdded);
    instance.on('file-removed', handleRemoved);
    instance.on('restriction-failed', handleRestrictionFailed);

    setUppy(instance);

    return () => {
      instance.off('file-added', handleAdded);
      instance.off('file-removed', handleRemoved);
      instance.off('restriction-failed', handleRestrictionFailed);
      instance.destroy();
      setUppy(null);
    };
  }, []);

  useEffect(() => {
    if (!uppy) return;
    if (mountedResetRef.current === resetKey) return;
    mountedResetRef.current = resetKey;
    for (const f of uppy.getFiles()) {
      uppy.removeFile(f.id);
    }
  }, [resetKey, uppy]);

  if (!uppy) {
    return (
      <div className="flex h-[195px] items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-slate-900/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
        Loading Uppy uploader...
      </div>
    );
  }

  return (
    <div
      data-uppy-theme={theme}
      className="mvx-uppy-shell overflow-hidden rounded-xl border border-purple-200/80 dark:border-[#582090]/30"
    >
      <Dashboard
        uppy={uppy}
        width="100%"
        height={195}
        hideUploadButton
        hideProgressAfterFinish
        proudlyDisplayPoweredByUppy={false}
        disabled={disabled}
        theme={theme}
        note="PDF, ZIP, source code (.py, .ts, .tsx, .js, .json, .md, .txt), or images — 1 file, max 2 MB"
      />
    </div>
  );
}
