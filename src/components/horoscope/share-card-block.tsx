"use client";

import { useState } from "react";
import Image from "next/image";

export function ShareCardBlock({
  imageUrl,
  pageUrl,
  title,
  labels,
}: {
  imageUrl: string;
  pageUrl: string;
  title: string;
  labels: {
    title: string;
    download: string;
    share: string;
    copy: string;
    copied: string;
  };
}) {
  const [copied, setCopied] = useState(false);
  const encodedUrl = encodeURIComponent(pageUrl);
  const encodedTitle = encodeURIComponent(title);
  async function share() {
    if (navigator.share) {
      await navigator.share({ title, text: title, url: pageUrl });
      return;
    }
    await navigator.clipboard.writeText(pageUrl);
    setCopied(true);
  }
  async function copy() {
    await navigator.clipboard.writeText(pageUrl);
    setCopied(true);
  }
  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-5 md:p-7">
      <h2 className="text-h2 font-semibold">{labels.title}</h2>
      <Image
        src={imageUrl}
        alt={title}
        width={324}
        height={405}
        unoptimized
        className="mt-4 aspect-[4/5] w-full max-w-xs rounded-xl border border-border object-cover"
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={imageUrl}
          download
          className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-small font-semibold text-primary-foreground"
        >
          {labels.download}
        </a>
        <button
          type="button"
          onClick={share}
          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:bg-secondary"
        >
          {labels.share}
        </button>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:bg-secondary"
        >
          {copied ? labels.copied : labels.copy}
        </button>
        <a
          href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:bg-secondary"
        >
          WhatsApp
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:bg-secondary"
        >
          Facebook
        </a>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-small font-semibold hover:bg-secondary"
        >
          X
        </a>
      </div>
    </section>
  );
}
