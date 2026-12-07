import React, { useRef, useState } from 'react';
import { CheckCircle2, FileText, Trash2, UploadCloud, AlertCircle } from 'lucide-react';
import type { UploadedDocumentMeta } from '../../types';
import { API_CONFIG } from '../../services/api';

const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_EXTENSIONS = ['pdf', 'txt', 'docx'] as const;

interface FileDropzoneProps {
  selectedFile: UploadedDocumentMeta | null;
  uploadProgress: number;
  errorMessage: string | null;
  onSelectFile: (file: UploadedDocumentMeta, rawFile?: File) => void;
  onRemoveFile: () => void;
  onValidationError: (message: string) => void;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  selectedFile,
  uploadProgress,
  errorMessage,
  onSelectFile,
  onRemoveFile,
  onValidationError,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
      onValidationError(
        `Unsupported file format ".${ext || 'unknown'}". Please upload a PDF, TXT, or DOCX file.`
      );
      return;
    }

    if (file.size === 0) {
      onValidationError('The selected file appears to be empty (0 bytes).');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      onValidationError(
        `File exceeds the 100 MB limit (${formatBytes(file.size)} selected). Please choose a smaller document.`
      );
      return;
    }

    onSelectFile({
      name: file.name,
      sizeBytes: file.size,
      extension: ext as 'pdf' | 'txt' | 'docx',
      mimeType: file.type || 'application/octet-stream',
    }, file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleLoadSampleFile = () => {
    if (!API_CONFIG.isDemoMode) return;
    onSelectFile({
      name: 'Distributed_Systems_Consensus_Notes.pdf',
      sizeBytes: 3_420_180,
      extension: 'pdf',
      mimeType: 'application/pdf',
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#F5F3FF]">1. Study Material Upload</h2>
          <p className="text-xs text-[#A5A9C5]">
            Supported formats: PDF, TXT, DOCX · Maximum file size: 100 MB
          </p>
        </div>

        {!selectedFile && API_CONFIG.isDemoMode && (
          <button
            type="button"
            onClick={handleLoadSampleFile}
            className="text-xs font-medium text-[#C4B5FD] hover:text-[#F5F3FF] underline underline-offset-4 transition-colors"
          >
            Use sample PDF notes
          </button>
        )}
      </div>

      {!selectedFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
            isDragging
              ? 'border-[#8B5CF6] bg-[#6D28D9]/12'
              : errorMessage
              ? 'border-rose-400/50 bg-rose-500/[0.04]'
              : 'border-[#C4B5FD]/20 bg-[#10152B]/70 hover:border-[#8B5CF6]/45'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.txt,.docx"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
              e.target.value = '';
            }}
          />

          <div className="mx-auto w-12 h-12 rounded-xl bg-[#151B35] border border-[#C4B5FD]/15 flex items-center justify-center text-[#C4B5FD]">
            <UploadCloud className="w-6 h-6" />
          </div>

          <p className="mt-4 text-sm font-semibold text-[#F5F3FF]">
            Drag and drop your study document here
          </p>
          <p className="mt-1 text-xs text-[#A5A9C5]">
            PDF, DOCX, or TXT up to 100 MB
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-5 inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold text-[#F5F3FF] bg-[#151B35] border border-[#C4B5FD]/22 hover:border-[#8B5CF6]/60 transition-colors"
          >
            Browse Files
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#10152B] border border-[#8B5CF6]/30 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#6D28D9]/25 border border-[#8B5CF6]/35 flex items-center justify-center text-[#C4B5FD] shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F5F3FF] truncate">
                  {selectedFile.name}
                </p>
                <p className="mt-1 text-xs text-[#A5A9C5] tabular-nums">
                  {selectedFile.extension.toUpperCase()} Document ·{' '}
                  {formatBytes(selectedFile.sizeBytes)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRemoveFile}
              aria-label="Remove selected file"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-500/10 border border-rose-400/20 transition-colors shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[#C4B5FD]">
                {uploadProgress >= 100 ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Ready for configuration</span>
                  </>
                ) : (
                  <span>{API_CONFIG.isDemoMode ? 'File ready' : 'File selected; it uploads when generation starts'}</span>
                )}
              </span>
              <span className="font-mono tabular-nums text-[#A5A9C5]">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#151B35] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-[#2546D3] transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
