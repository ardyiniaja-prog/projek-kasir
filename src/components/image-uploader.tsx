"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useToast } from "@/components/toast";

export function ImageUploader({
  value,
  onChange,
  label,
  hint,
  aspect = "aspect-square",
  className,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  label: string;
  hint?: string;
  aspect?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload gagal.");
      onChange(data.url);
      toast(`${label} berhasil diunggah.`, "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Upload gagal.", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11.5px] font-semibold text-forest-900">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="flex items-center gap-1 text-[10px] font-semibold text-ember/80 transition hover:text-ember"
          >
            <Trash2 size={11} /> Hapus
          </button>
        )}
      </div>

      <div className={cn("relative overflow-hidden rounded-xl bg-sand ring-1 ring-forest-900/10", aspect)}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center pb-6 text-muted/50">
            <ImagePlus size={22} />
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 grid place-items-center bg-forest-950/50">
            <Loader2 size={20} className="animate-spin text-cream" />
          </div>
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="absolute bottom-2 right-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-forest-900 shadow-sm backdrop-blur transition hover:bg-white"
        >
          {value ? "Ganti" : "Unggah"}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }}
        />
      </div>
      {hint && <p className="mt-1 text-[9.5px] leading-snug text-muted">{hint}</p>}
    </div>
  );
}
