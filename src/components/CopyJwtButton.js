"use client";

import { useState } from "react";
import { useToast } from "./ToastProvider";

export default function CopyJwtButton({ token }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      showToast({
        type: "success",
        title: "Copied",
        message: "JWT token copied to clipboard.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast({
        type: "error",
        message: "Unable to copy JWT token automatically.",
      });
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-900/70"
    >
      {copied ? "Copied!" : "Copy JWT"}
    </button>
  );
}
