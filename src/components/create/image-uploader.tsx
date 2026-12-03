'use client';

import { useCallback, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';

export type UploadedAsset = {
  id: string;
  url: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  fileName: string;
};

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif';

/**
 * Real file upload. A URL-only field is never the only path.
 *
 * The upload goes to the app's own route, which inspects the actual bytes on the
 * server. The asset returned is a LOCAL DEMO asset and is labelled as such: it
 * cannot become live token metadata.
 */
export function ImageUploader({ value, onChange }: { value: UploadedAsset | null; onChange: (asset: UploadedAsset | null) => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [lastFile, setLastFile] = useState<File | null>(null);

  const upload = useCallback(
    (file: File) => {
      setError(null);
      setLastFile(file);
      if (!ACCEPT.split(',').includes(file.type)) {
        setError('Use a PNG, JPEG, WebP or GIF image. SVG and HTML are rejected by the server.');
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(`That file is ${(file.size / 1_048_576).toFixed(2)} MB. The limit is 2 MB.`);
        return;
      }
      setBusy(true);
      setProgress(0);
      const form = new FormData();
      form.append('file', file);
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open('POST', '/api/storage/upload');
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onload = () => {
        setBusy(false);
        try {
          const payload = JSON.parse(xhr.responseText) as { ok?: boolean; asset?: UploadedAsset; error?: string; code?: string };
          if (xhr.status >= 200 && xhr.status < 300 && payload.ok && payload.asset) {
            onChange(payload.asset);
            setProgress(100);
          } else {
            setError(payload.error ?? `Upload failed (${xhr.status}).`);
          }
        } catch {
          setError(`Upload failed with an unreadable response (${xhr.status}).`);
        }
      };
      xhr.onerror = () => {
        setBusy(false);
        setError('The upload could not reach the server. Nothing was created; retry when the connection is back.');
      };
      xhr.onabort = () => {
        setBusy(false);
        setError('Upload cancelled. The draft keeps the previous image.');
      };
      xhr.send(form);
    },
    [onChange],
  );

  const cancel = () => {
    xhrRef.current?.abort();
  };

  return (
    <div>
      <div
        className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          dragging ? 'border-violet-400 bg-violet-50' : 'border-zinc-300 bg-zinc-50/60'
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) upload(file);
        }}
      >
        {value ? (
          <div className="flex w-full flex-col items-center gap-2 sm:flex-row sm:items-start">
            <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-zinc-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={value.url} alt="Uploaded token artwork preview" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-[12.5px] font-medium">{value.fileName}</p>
              <p className="text-[11px] text-zinc-500">
                {value.mime} · {(value.bytes / 1024).toFixed(0)} KB{value.width && value.height ? ` · ${value.width}×${value.height}` : ''}
              </p>
              <p className="mt-0.5 break-all font-mono text-[10px] text-zinc-400">sha256 {value.sha256.slice(0, 24)}…</p>
              <p className="mt-1 text-[10.5px] text-amber-700">Local DEMO asset — not eligible as live metadata.</p>
            </div>
            <div className="flex gap-1">
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => inputRef.current?.click()}>
                Replace
              </button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => onChange(null)} aria-label="Remove image">
                <Trash2 aria-hidden className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <UploadCloud aria-hidden className="h-6 w-6 text-violet-700" />
            <div>
              <p className="text-[13px] font-medium">Drop an image here, or choose a file</p>
              <p className="mt-0.5 text-[11.5px] text-zinc-500">PNG, JPEG, WebP or GIF · up to 2 MB · at least 32×32px</p>
            </div>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => inputRef.current?.click()} disabled={busy}>
              <ImagePlus aria-hidden className="h-3.5 w-3.5" /> Choose file
            </button>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
            event.target.value = '';
          }}
          aria-label="Choose token artwork"
        />

        {busy && (
          <div className="mt-2 w-full max-w-xs">
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Upload progress">
              <span style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <Loader2 aria-hidden className="h-3 w-3 animate-spin" /> Uploading {progress}%
              </span>
              <button type="button" className="underline" onClick={cancel}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-2 flex items-start gap-1 text-left text-[11.5px] text-red-700" role="alert">
            <AlertCircle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {error}{' '}
              {lastFile && (
                <button type="button" className="underline" onClick={() => upload(lastFile)}>
                  Retry
                </button>
              )}
            </span>
          </p>
        )}
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
        The uploader never requests a wallet signature and never creates a token. Upload is bounded and inspected server-side; the same operation resumes from the saved draft.
      </p>
    </div>
  );
}
