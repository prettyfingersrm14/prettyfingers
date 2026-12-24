"use client";
import { useState } from "react";
export default function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="linkbox"><input readOnly value={url} aria-label="Your referral link" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn btn-dark btn-sm" onClick={async () => { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); }}>{done ? "Copied" : "Copy"}</button></div>
  );
}
