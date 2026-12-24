"use client";
import { useRef, useState } from "react";

/** Styled upload field: dashed drop area, file names and thumbnails. Works inside server-action forms. */
export default function FileField({ name, label, multiple = false, accept = "image/*", hint }: { name: string; label: string; multiple?: boolean; accept?: string; hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);
  const pick = () => { files.forEach((f) => URL.revokeObjectURL(f.url)); setFiles(Array.from(ref.current?.files ?? []).map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))); };
  return (
    <div className="ff">
      <span className="ff-label">{label}</span>
      <label className="ff-drop">
        <input ref={ref} type="file" name={name} accept={accept} multiple={multiple} onChange={pick} />
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" /></svg>
        <span><b>{files.length ? `${files.length} selected` : multiple ? "Choose photos" : "Choose a photo"}</b><small>{hint ?? "JPG, PNG or WebP"}</small></span>
      </label>
      {files.length > 0 && <ul className="ff-list">{files.map((f) => <li key={f.url}><img src={f.url} alt="" /><span>{f.name}</span></li>)}</ul>}
    </div>
  );
}
