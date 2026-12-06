"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { InputHTMLAttributes } from "react";
import { z } from "zod";
import { ApiClientError, postApi } from "@/src/lib/api/client";
import {
  formatNumber,
  localizeZodiacSign,
  type AppLocale,
} from "@/src/lib/i18n-format";
import { ApiFeedback } from "./api-feedback";

const planetSchema = z.object({
  tropicalLongitude: z.number(),
  siderealLongitude: z.number(),
  sign: z.string(),
  degreeInSign: z.number(),
});

const chartSchema = z.object({
  birthTimeUtc: z.string(),
  ascendant: z.object({
    tropicalLongitude: z.number(),
    siderealLongitude: z.number(),
    sign: z.string(),
    degreeInSign: z.number(),
  }),
  moonSign: z.string(),
  planets: z.record(z.string(), planetSchema),
  houses: z.record(z.string(), z.number()),
  tithi: z.object({ index: z.number(), name: z.string(), paksha: z.string() }),
  nakshatra: z.object({
    index: z.number(),
    name: z.string(),
    pada: z.number(),
  }),
});

const planetOrder = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Rahu",
  "Ketu",
] as const;

const placeSchema = z.array(
  z.object({
    name: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    timezone: z.string().optional(),
  }),
);

const housesInChart = [
  { house: 1, x: 200, y: 66 },
  { house: 2, x: 300, y: 100 },
  { house: 3, x: 332, y: 150 },
  { house: 4, x: 300, y: 200 },
  { house: 5, x: 332, y: 250 },
  { house: 6, x: 300, y: 300 },
  { house: 7, x: 200, y: 334 },
  { house: 8, x: 100, y: 300 },
  { house: 9, x: 68, y: 250 },
  { house: 10, x: 100, y: 200 },
  { house: 11, x: 68, y: 150 },
  { house: 12, x: 100, y: 100 },
];

export function KundliForm({
  locale,
  labels,
}: {
  locale: AppLocale;
  labels: {
    dob: string;
    tob: string;
    latitude: string;
    longitude: string;
    timezone: string;
    location: string;
    searching: string;
    placeUnavailable: string;
    coordinatesHint: string;
    placeAttribution: string;
    calculate: string;
    loading: string;
    privacy: string;
    unavailable: string;
    ascendant: string;
    moonSign: string;
    tithi: string;
    nakshatra: string;
    planets: string;
    planet: string;
    sign: string;
    house: string;
    chart: string;
    interpretation: string;
    ascendantMeaning: string;
    ascendantDescription: string;
    moonMeaning: string;
    moonDescription: string;
    planetNames: Record<(typeof planetOrder)[number], string>;
  };
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<z.output<typeof chartSchema> | null>(null);
  const [latitude, setLatitude] = useState("23.8103");
  const [longitude, setLongitude] = useState("90.4125");
  const [timezone, setTimezone] = useState("Asia/Dhaka");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    setChart(null);
    try {
      const data = await postApi("/api/v1/kundli", chartSchema, locale, {
        dob: String(formData.get("dob")),
        tob: String(formData.get("tob")),
        lat: Number(latitude),
        lng: Number(longitude),
        tz: timezone,
      });
      setChart(data);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 md:grid-cols-2 md:p-7"
        onSubmit={handleSubmit}
      >
        <PlaceSearch
          locale={locale}
          labels={{
            location: labels.location,
            searching: labels.searching,
            unavailable: labels.placeUnavailable,
            coordinatesHint: labels.coordinatesHint,
            placeAttribution: labels.placeAttribution,
          }}
          onSelect={(place) => {
            setLatitude(String(place.latitude));
            setLongitude(String(place.longitude));
            setTimezone(place.timezone ?? "");
          }}
        />
        <Field
          id="kundli-dob"
          name="dob"
          label={labels.dob}
          type="date"
          required
        />
        <Field
          id="kundli-tob"
          name="tob"
          label={labels.tob}
          type="time"
          defaultValue="12:00"
          required
        />
        <Field
          id="kundli-lat"
          name="lat"
          label={labels.latitude}
          type="number"
          min="-90"
          max="90"
          step="any"
          value={latitude}
          onChange={(event) => setLatitude(event.target.value)}
          required
        />
        <Field
          id="kundli-lng"
          name="lng"
          label={labels.longitude}
          type="number"
          min="-180"
          max="180"
          step="any"
          value={longitude}
          onChange={(event) => setLongitude(event.target.value)}
          required
        />
        <Field
          id="kundli-tz"
          name="tz"
          label={labels.timezone}
          type="text"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
          required
        />
        <button
          className="inline-flex min-h-11 items-center justify-center cursor-pointer self-end rounded-xl px-5 text-button font-semibold text-primary-foreground disabled:opacity-50"
          type="submit"
          disabled={loading}
          style={{background: '#010736'}}
        >
          {loading ? labels.loading : labels.calculate}
        </button>
      </form>

      <p className="mt-3 text-xs text-muted-foreground">{labels.privacy}</p>
      <ApiFeedback
        loading={loading ? labels.loading : undefined}
        error={error}
      />

      {chart ? (
        <section className="mt-6 space-y-5" aria-live="polite">
          <NorthIndianChart
            chart={chart}
            locale={locale}
            label={labels.chart}
            planetNames={labels.planetNames}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ResultCard
              label={labels.ascendant}
              value={`${localizeZodiacSign(
                chart.ascendant.sign,
                locale,
              )} · ${formatNumber(chart.ascendant.degreeInSign, locale)}°`}
            />
            <ResultCard
              label={labels.moonSign}
              value={localizeZodiacSign(chart.moonSign, locale)}
            />
            <ResultCard
              label={labels.tithi}
              value={`${chart.tithi.name} · ${chart.tithi.paksha}`}
            />
            <ResultCard
              label={labels.nakshatra}
              value={`${chart.nakshatra.name} · ${chart.nakshatra.pada}`}
            />
          </div>

          <section
            className="grid gap-4 md:grid-cols-2"
            aria-label={labels.interpretation}
          >
            <InterpretationCard
              title={labels.ascendantMeaning}
              body={labels.ascendantDescription}
              sign={localizeZodiacSign(chart.ascendant.sign, locale)}
            />
            <InterpretationCard
              title={labels.moonMeaning}
              body={labels.moonDescription}
              sign={localizeZodiacSign(chart.moonSign, locale)}
            />
          </section>

          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <h2 className="p-5 text-h3 font-semibold">{labels.planets}</h2>
            <table className="w-full border-collapse text-left text-small">
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-semibold">{labels.planet}</th>
                  <th className="px-5 py-3 font-semibold">{labels.sign}</th>
                  <th className="px-5 py-3 font-semibold">{labels.house}</th>
                </tr>
              </thead>
              <tbody>
                {planetOrder.map((planet) => {
                  const position = chart.planets[planet];
                  if (!position) return null;
                  return (
                    <tr key={planet} className="border-t border-border">
                      <th className="px-5 py-3 font-medium">
                        {labels.planetNames[planet]}
                      </th>
                      <td className="px-5 py-3">
                        {localizeZodiacSign(position.sign, locale)}
                      </td>
                      <td className="px-5 py-3">
                        {chart.houses[position.sign] ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function PlaceSearch({
  locale,
  labels,
  onSelect,
}: {
  locale: AppLocale;
  labels: {
    location: string;
    searching: string;
    unavailable: string;
    coordinatesHint: string;
    placeAttribution: string;
  };
  onSelect: (place: z.output<typeof placeSchema>[number]) => void;
}) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<z.output<typeof placeSchema>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(false);

  useEffect(() => {
    const normalized = query.trim();
    if (selected || normalized.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/geocode?q=${encodeURIComponent(normalized)}&lang=${locale}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) throw new Error(labels.unavailable);
          return placeSchema.parse(await response.json());
        })
        .then((results) => {
          setPlaces(results);
          setError(null);
        })
        .catch((cause: unknown) => {
          if (!controller.signal.aborted) {
            setPlaces([]);
            setError(
              cause instanceof Error ? cause.message : labels.unavailable,
            );
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [labels.unavailable, locale, query, selected]);

  return (
    <div className="relative md:col-span-2">
      <label className="text-small font-semibold" htmlFor="kundli-place">
        {labels.location}
      </label>
      <input
        id="kundli-place"
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={places.length > 0}
        aria-controls="kundli-place-options"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setSelected(false);
          setQuery(event.target.value);
          setPlaces([]);
          setError(null);
          setLoading(false);
        }}
        className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
      />
      {loading ? (
        <p className="mt-1 text-xs text-muted-foreground" role="status">
          {labels.searching}
        </p>
      ) : null}
      {error ? (
        <p className="mt-1 text-xs text-destructive" role="status">
          {error}
        </p>
      ) : null}
      {places.length ? (
        <ul
          id="kundli-place-options"
          role="listbox"
          className="absolute inset-x-0 z-10 mt-1 max-h-60 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-card"
        >
          {places.map((place) => (
            <li
              key={`${place.name}:${place.latitude}:${place.longitude}`}
              role="option"
              aria-selected="false"
            >
              <button
                type="button"
                className="w-full rounded-lg px-3 py-2 text-left text-small hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  onSelect(place);
                  setSelected(true);
                  setQuery(place.name);
                  setPlaces([]);
                }}
              >
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-1 text-xs text-muted-foreground">
        {labels.coordinatesHint}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        <a
          href="https://www.geoapify.com/"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          {labels.placeAttribution}
        </a>
        {" · "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          © OpenStreetMap contributors
        </a>
      </p>
    </div>
  );
}

function NorthIndianChart({
  chart,
  locale,
  label,
  planetNames,
}: {
  chart: z.output<typeof chartSchema>;
  locale: AppLocale;
  label: string;
  planetNames: Record<(typeof planetOrder)[number], string>;
}) {
  const signs = [
    "Aries",
    "Taurus",
    "Gemini",
    "Cancer",
    "Leo",
    "Virgo",
    "Libra",
    "Scorpio",
    "Sagittarius",
    "Capricorn",
    "Aquarius",
    "Pisces",
  ];
  const placements = new Map<number, { sign: string; planets: string[] }>();
  for (const [sign, house] of Object.entries(chart.houses)) {
    const planetLabels = Object.entries(chart.planets)
      .filter(([, position]) => position.sign === sign)
      .map(
        ([name]) => planetNames[name as (typeof planetOrder)[number]] ?? name,
      );
    placements.set(house, { sign, planets: planetLabels });
  }
  const ascendantIndex = signs.indexOf(chart.ascendant.sign);
  return (
    <figure className="mx-auto w-full max-w-lg rounded-2xl border border-border bg-card p-4">
      <figcaption className="mb-3 text-center text-h3 font-semibold">
        {label}
      </figcaption>
      <svg
        viewBox="0 0 400 400"
        role="img"
        aria-label={label}
        className="w-full text-foreground"
      >
        <rect
          x="2"
          y="2"
          width="396"
          height="396"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M2 2 398 398 M398 2 2 398 M200 2 398 200 200 398 2 200Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        {housesInChart.map(({ house, x, y }) => {
          const placement = placements.get(house);
          const sign =
            placement?.sign ?? signs[(ascendantIndex + house - 1 + 12) % 12];
          return (
            <g key={house} textAnchor="middle">
              <text x={x} y={y} className="fill-muted-foreground" fontSize="12">
                {formatNumber(house, locale)} ·{" "}
                {localizeZodiacSign(sign, locale)}
              </text>
              <text x={x} y={y + 16} className="fill-primary" fontSize="11">
                {placement?.planets.join(" · ")}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function InterpretationCard({
  title,
  body,
  sign,
}: {
  title: string;
  body: string;
  sign: string;
}) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-h3 font-semibold">
        {title}: {sign}
      </h2>
      <p className="mt-2 text-small leading-6 text-muted-foreground">{body}</p>
    </article>
  );
}

function Field({
  id,
  name,
  label,
  type,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
}) {
  return (
    <div>
      <label className="text-small font-semibold" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 text-body"
        {...props}
      />
    </div>
  );
}

function ResultCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <p className="text-small text-muted-foreground">{label}</p>
      <p className="mt-1 text-h3 font-semibold">{value}</p>
    </div>
  );
}
