"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { getApi } from "@/src/lib/api/client";
import {
  AdminCard,
  ErrorState,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
  StatCard,
} from "./primitives";

const panjikaSchema = z.object({
  date: z.string(),
  ayanamsa: z.number(),
  moonSign: z.string(),
  tithi: z.object({ index: z.number(), name: z.string(), paksha: z.string() }),
  nakshatra: z.object({
    index: z.number(),
    name: z.string(),
    pada: z.number(),
  }),
  moonPhase: z.object({
    angle: z.number(),
    illumination: z.number(),
    name: z.string(),
  }),
  houses: z.unknown(),
  panjika: z.object({
    weekday: z.string(),
    bengaliDate: z.object({
      year: z.number(),
      month: z.string(),
      day: z.number(),
    }),
    sunrise: z.string().nullable(),
    sunset: z.string().nullable(),
    rahuKal: z.object({ start: z.string(), end: z.string() }).nullable(),
  }),
  planets: z.record(
    z.string(),
    z.object({
      tropicalLongitude: z.number(),
      siderealLongitude: z.number(),
      sign: z.string(),
      degreeInSign: z.number(),
      retrograde: z.boolean(),
    }),
  ),
});

type Panjika = z.output<typeof panjikaSchema>;

function dhakaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function orUnavailable(value: string | number | null | undefined) {
  return value === null || value === undefined || value === ""
    ? "Unavailable"
    : String(value);
}

export function PanjikaPanel() {
  const [date, setDate] = useState(dhakaToday());
  const [data, setData] = useState<Panjika | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (target: string) => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const result = await getApi(
        `/api/admin/panjika?date=${encodeURIComponent(target)}`,
        panjikaSchema,
        "en",
      );
      setData(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load panjika.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    void load(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const planetEntries = data ? Object.entries(data.planets) : [];

  return (
    <div>
      <PageHeader
        title="Panjika"
        description="Read-only view of computed astronomical and Bengali calendar data."
        actions={
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void load(date);
            }}
          >
            <Field label="Date">
              <input
                type="date"
                className={inputClass}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Load
            </button>
          </form>
        }
      />

      {loading ? <LoadingState label="Computing sky facts…" /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load(date)} /> : null}

      {data && !loading ? (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Gregorian date"
              value={data.date}
              hint={data.panjika.weekday}
            />
            <StatCard
              label="Bengali date"
              value={`${data.panjika.bengaliDate.day} ${data.panjika.bengaliDate.month}`}
              hint={`Year ${data.panjika.bengaliDate.year}`}
            />
            <StatCard
              label="Tithi"
              value={data.tithi.name}
              hint={`${data.tithi.paksha} · #${data.tithi.index}`}
            />
            <StatCard
              label="Nakshatra"
              value={data.nakshatra.name}
              hint={`Pada ${data.nakshatra.pada} · #${data.nakshatra.index}`}
            />
            <StatCard
              label="Moon sign"
              value={data.moonSign}
              hint={`Phase: ${data.moonPhase.name}`}
            />
            <StatCard
              label="Moon illumination"
              value={`${Math.round(data.moonPhase.illumination * 100)}%`}
              hint={`Angle ${Math.round(data.moonPhase.angle)}°`}
            />
            <StatCard
              label="Sunrise"
              value={orUnavailable(data.panjika.sunrise)}
            />
            <StatCard
              label="Sunset"
              value={orUnavailable(data.panjika.sunset)}
            />
            <StatCard
              label="Rahu Kal"
              value={
                data.panjika.rahuKal
                  ? `${data.panjika.rahuKal.start} – ${data.panjika.rahuKal.end}`
                  : "Unavailable"
              }
            />
            <StatCard label="Ayanamsa" value={data.ayanamsa.toFixed(4)} />
          </div>

          <AdminCard>
            <h2 className="text-sm font-semibold text-foreground">
              Planetary positions (sidereal)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-3 py-2 font-semibold">Planet</th>
                    <th className="px-3 py-2 font-semibold">Sign</th>
                    <th className="px-3 py-2 font-semibold">Degree</th>
                    <th className="px-3 py-2 font-semibold">Retrograde</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {planetEntries.map(([name, position]) => (
                    <tr key={name}>
                      <td className="px-3 py-2 font-medium text-foreground">
                        {name}
                      </td>
                      <td className="px-3 py-2">{position.sign}</td>
                      <td className="px-3 py-2">
                        {position.degreeInSign.toFixed(2)}°
                      </td>
                      <td className="px-3 py-2">
                        {position.retrograde ? "Yes" : "No"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </div>
      ) : null}
    </div>
  );
}
