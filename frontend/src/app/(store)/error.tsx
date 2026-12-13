"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";

export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="rounded-full bg-white p-4">
        <AlertTriangle className="h-7 w-7 text-amber-600" />
      </span>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">Something slipped a gear.</h1>
      <p className="mt-2 max-w-md text-sm text-ink-500">
        We could not load this page. It may be a temporary connection issue with the store API.
      </p>
      <div className="mt-6 flex gap-2">
        <button onClick={reset} className="btn-primary">
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
        <Link href="/" className="btn-outline">
          Back home
        </Link>
      </div>
    </div>
  );
}
