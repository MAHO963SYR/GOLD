"use client";

import { useCallback, useState } from "react";
import type { TimeframeValue } from "@/lib/symbols";
import { TIMEFRAMES } from "@/lib/symbols";

interface TimeframeUpload {
  timeframe: TimeframeValue;
  dataUrl: string;
  fileName: string;
}

interface Props {
  uploads: TimeframeUpload[];
  onUploadsChange: (uploads: TimeframeUpload[]) => void;
  disabled?: boolean;
}

export function TimeframeUploader({ uploads, onUploadsChange, disabled }: Props) {
  const [dragOver, setDragOver] = useState<TimeframeValue | null>(null);

  const handleFile = useCallback(
    async (file: File, timeframe: TimeframeValue) => {
      if (!file.type.startsWith("image/")) {
        alert("الرجاء اختيار ملف صورة فقط");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const existing = uploads.filter((u) => u.timeframe !== timeframe);
        onUploadsChange([...existing, { timeframe, dataUrl, fileName: file.name }]);
      };
      reader.readAsDataURL(file);
    },
    [uploads, onUploadsChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, timeframe: TimeframeValue) => {
      e.preventDefault();
      setDragOver(null);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file, timeframe);
    },
    [handleFile]
  );

  const removeUpload = (timeframe: TimeframeValue) => {
    onUploadsChange(uploads.filter((u) => u.timeframe !== timeframe));
  };

  const getUpload = (tf: TimeframeValue) => uploads.find((u) => u.timeframe === tf);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {TIMEFRAMES.map((tf) => {
        const upload = getUpload(tf.value);
        const isOver = dragOver === tf.value;

        return (
          <div
            key={tf.value}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(tf.value);
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={(e) => handleDrop(e, tf.value)}
            className={`relative group rounded-2xl overflow-hidden transition-all duration-300 ${
              isOver ? "ring-2 ring-amber-400 scale-[1.02]" : ""
            } ${upload ? "glass border-amber-500/30" : "glass glass-hover"}`}
          >
            {upload ? (
              <>
                <img
                  src={upload.dataUrl}
                  alt={`Chart ${tf.label}`}
                  className="w-full h-40 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute bottom-0 right-0 left-0 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono-tech text-amber-400">{tf.value}</span>
                    <button
                      onClick={() => removeUpload(tf.value)}
                      disabled={disabled}
                      className="w-6 h-6 rounded-full bg-red-500/80 hover:bg-red-500 text-white text-xs flex items-center justify-center transition-colors disabled:opacity-50"
                      title="حذف"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="text-sm font-semibold truncate">{tf.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">{upload.fileName}</div>
                </div>
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold">
                  ✓ جاهز
                </div>
              </>
            ) : (
              <label className="block cursor-pointer p-5 h-40 flex flex-col items-center justify-center text-center hover:bg-white/[0.02] transition-colors">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-amber-400">
                    <path d="M12 4v16m8-8H4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="font-mono-tech text-amber-400 text-sm font-bold mb-1">{tf.value}</div>
                <div className="text-sm font-semibold mb-1">{tf.label}</div>
                <div className="text-[10px] text-slate-500">اسحب أو اضغط للرفع</div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={disabled}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f, tf.value);
                  }}
                />
              </label>
            )}
          </div>
        );
      })}
    </div>
  );
}

export type { TimeframeUpload };
