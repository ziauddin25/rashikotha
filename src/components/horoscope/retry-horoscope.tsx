"use client";

import { useRouter } from "next/navigation";

export function RetryHoroscope({ label }: { label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="mt-3 inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold text-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"
    >
      {label}
    </button>
  );
}
