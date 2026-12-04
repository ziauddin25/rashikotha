import { ZodiacImage } from "@/src/components/horoscope/zodiac-image";

export interface HeroPeriodTab {
  key: string;
  href: string;
  label: string;
  current: boolean;
}

export function ImgsHoroscope({
  slug,
  name,
  datesLabel,
  artworkAlt,
}: {
  slug: string;
  name: string;
  datesLabel: string;
  artworkAlt: string;
}) {
  return (
        <div className="mx-auto w-full max-w-md lg:max-w-none">
        <ZodiacImage
            slug={slug}
            alt={artworkAlt}
            caption={`${name} · ${datesLabel}`}
            preload
        />
        </div>
  );
};
