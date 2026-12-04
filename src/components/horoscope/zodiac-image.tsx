"use client";

import Image from "next/image";
import { useState } from "react";
import { zodiacSigns } from "@/src/constants/signs";
import { zodiacPaths } from "@/src/constants/zodiac-paths";
import { getZodiacImage } from "@/src/lib/horoscope/zodiac-images";
import { cn } from "@/src/lib/utils";

/**
 * Displays the custom zodiac plate from `public/rashi-imgs/` using Next.js Image,
 * falling back gracefully to vector constellation artwork if the file cannot load.
 */
export function ZodiacImage({
  slug,
  alt,
  caption,
  preload = false,
  className,
}: {
  slug: string;
  alt: string;
  caption?: string;
  preload?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const asset = getZodiacImage(slug);
  const sign = zodiacSigns.find((item) => item.slug === slug);
  const vectorPath = sign ? zodiacPaths[sign.slug] : undefined;
  const showImage = Boolean(asset) && !failed;

  return (
    <figure
      className={cn(
        "relative overflow-hidden rounded-2xl border border-amber-200/40 bg-[#f2ede1] shadow-sm dark:border-white/15 dark:bg-[#1d1734]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        {showImage && asset ? (
          <Image
            src={asset.src}
            alt={alt}
            fill
            preload={preload}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 44vw, 460px"
            className="object-contain object-center p-2 sm:p-2.5"
            onError={() => setFailed(true)}
          />
        ) : (
          <div
            role="img"
            aria-label={alt}
            className="flex size-full flex-col items-center justify-center gap-3 bg-secondary/40 text-primary"
          >
            {vectorPath ? (
              <svg
                viewBox="0 0 100 100"
                className="size-24 text-primary"
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={vectorPath} />
              </svg>
            ) : (
              <span className="text-5xl" aria-hidden="true">
                {sign?.symbol ?? "✦"}
              </span>
            )}
          </div>
        )}
      </div>
      {caption ? (
        <figcaption className="border-t border-black/10 bg-[#ebe4d4]/85 px-3 py-1.5 text-center text-xs font-medium tracking-wide text-[#3b334f] dark:border-white/10 dark:bg-black/25 dark:text-amber-100/85">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
