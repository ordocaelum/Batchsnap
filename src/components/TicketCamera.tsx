"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCcw } from "lucide-react";

interface TicketCameraProps {
  onCapture: (file: File) => void;
}

/**
 * Module B — Native Camera Component.
 *
 * Uses the exact hardware-capture target from the spec: `capture="environment"`
 * forces the rear (document) camera instead of the selfie view, producing a
 * sharp scan of the paper plant ticket.
 */
export function TicketCamera({ onCapture }: TicketCameraProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setFileName(file.name);
    onCapture(file);
  }

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        id="ticket-camera"
        ref={inputRef}
        onChange={handleChange}
      />

      {previewUrl ? (
        <div className="overflow-hidden rounded-2xl border-4 border-emerald-500 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Captured plant ticket scan"
            className="max-h-72 w-full object-contain"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 bg-emerald-500 px-4 py-3 text-sm font-black text-white"
          >
            <RefreshCcw className="h-4 w-4" aria-hidden />
            Retake Ticket Scan
          </button>
          {fileName && (
            <p className="sr-only">Captured file: {fileName}</p>
          )}
        </div>
      ) : (
        <label
          htmlFor="ticket-camera"
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-4 border-dashed border-white/50 bg-white/10 px-6 py-12 text-center active:bg-white/20"
        >
          <Camera className="h-12 w-12 text-safety" aria-hidden strokeWidth={2.5} />
          <span className="text-lg font-black text-white">
            Scan Paper Plant Ticket
          </span>
          <span className="text-xs font-semibold text-white/70">
            Opens your rear camera — lay the ticket flat, fill the frame
          </span>
        </label>
      )}
    </div>
  );
}
