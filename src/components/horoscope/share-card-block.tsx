"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Share2 } from "lucide-react";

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
    <section className="mt-10 rounded-3xl border border-border bg-card p-6 shadow-card md:p-8">
      <div className="grid items-center gap-6 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[200px] overflow-hidden rounded-2xl border border-border bg-secondary/30" style={{height:'250px'}}>
          <Image
            src={imageUrl}
            alt={title}
            width={1080}
            height={1800}
            unoptimized
            className="h-auto w-full object-cover"
          />
        </div>

        <div className="min-w-0">
          <h2 className="text-h2 font-semibold text-foreground">
            {labels.title}
          </h2>
          <p className="mt-2 text-small text-muted-foreground">{title}</p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <a
              href={imageUrl}
              download
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-small font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Download className="size-4" aria-hidden="true" />
              {labels.download}
            </a>
            <button
              type="button"
              onClick={share}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-small font-semibold transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Share2 className="size-4" aria-hidden="true" />
              {labels.share}
            </button>
            <button
              type="button"
              onClick={copy}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-small font-semibold transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {copied ? (
                <Check className="size-4 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? labels.copied : labels.copy}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-semibold text-muted-foreground transition hover:border-primary/30 hover:text-primary"
            >
              WhatsApp
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-semibold text-muted-foreground transition hover:border-primary/30 hover:text-primary"
            >
              Facebook
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center rounded-full border border-border px-4 text-xs font-semibold text-muted-foreground transition hover:border-primary/30 hover:text-primary"
            >
              X
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
