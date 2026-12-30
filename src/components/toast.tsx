"use client";

import { useEffect } from "react";

export type ToastMessage = { type: "success" | "error"; text: string };

const SUCCESS_DURATION_MS = 5000;

/** Success messages close by themselves; errors stay until dismissed. */
export function Toast({
  message,
  onClose,
}: {
  message: ToastMessage | null;
  onClose: (message: null) => void;
}) {
  useEffect(() => {
    if (message?.type !== "success") return;
    const timer = setTimeout(() => onClose(null), SUCCESS_DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-50 flex justify-center px-4"
    >
      {message && (
        <div
          className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl py-2 pl-4 pr-2 text-white shadow-lg ${
            message.type === "success" ? "bg-green-700" : "bg-red-700"
          }`}
        >
          <span aria-hidden="true" className="text-lg font-bold">
            {message.type === "success" ? "✓" : "!"}
          </span>
          <p className="flex-1 font-medium">{message.text}</p>
          <button
            type="button"
            onClick={() => onClose(null)}
            aria-label="Close message"
            className="flex size-10 items-center justify-center rounded-lg text-xl outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
