"use client";

import { useState, type FormEvent } from "react";
import type { InputHTMLAttributes } from "react";
import { z } from "zod";
import { Link } from "@/src/i18n/navigation";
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
const savedChartSchema = z.object({
  chart: z.object({
    id: z.string(),
    name: z.string().nullable(),
    createdAt: z.string(),
    sign: z.string(),
  }),
});

type BirthChartInput = {
  dob: string;
  tob: string;
  lat: number;
  lng: number;
  tz: string;
  name?: string;
};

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
    calculate: string;
    loading: string;
    privacy: string;
    unavailable: string;
    chartName: string;
    saveChart: string;
    savingChart: string;
    chartSaved: string;
    signInToSave: string;
    accountLink: string;
    saveUnavailable: string;
    ascendant: string;
    moonSign: string;
    tithi: string;
    nakshatra: string;
    planets: string;
    planet: string;
    sign: string;
    house: string;
    planetNames: Record<(typeof planetOrder)[number], string>;
  };
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<z.output<typeof chartSchema> | null>(null);
  const [birthInput, setBirthInput] = useState<BirthChartInput | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [signInRequired, setSignInRequired] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("chartName") ?? "").trim();
    const input: BirthChartInput = {
      dob: String(formData.get("dob")),
      tob: String(formData.get("tob")),
      lat: Number(formData.get("lat")),
      lng: Number(formData.get("lng")),
      tz: String(formData.get("tz")),
      ...(name ? { name } : {}),
    };
    setLoading(true);
    setError(null);
    setSaveError(null);
    setSaved(false);
    setSignInRequired(false);
    setChart(null);
    setBirthInput(null);
    try {
      const data = await postApi("/api/v1/kundli", chartSchema, locale, {
        dob: input.dob,
        tob: input.tob,
        lat: input.lat,
        lng: input.lng,
        tz: input.tz,
      });
      setChart(data);
      setBirthInput(input);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError ? cause.message : labels.unavailable,
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!birthInput) return;
    setSaving(true);
    setSaveError(null);
    setSignInRequired(false);
    try {
      await postApi(
        "/api/v1/account/charts",
        savedChartSchema,
        locale,
        birthInput,
      );
      setSaved(true);
    } catch (cause) {
      if (cause instanceof ApiClientError && cause.status === 401) {
        setSignInRequired(true);
      } else {
        setSaveError(labels.saveUnavailable);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 md:grid-cols-2 md:p-7"
        onSubmit={handleSubmit}
      >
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
          defaultValue="23.8103"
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
          defaultValue="90.4125"
          required
        />
        <Field
          id="kundli-tz"
          name="tz"
          label={labels.timezone}
          type="text"
          defaultValue="Asia/Dhaka"
          required
        />
        <Field
          id="kundli-chart-name"
          name="chartName"
          label={labels.chartName}
          type="text"
          maxLength={80}
        />
        <button
          className="inline-flex min-h-11 items-center justify-center self-end rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          type="submit"
          disabled={loading}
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
          <div className="rounded-2xl border border-border bg-card p-5 md:p-7">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || saved}
              className="min-h-11 rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {saving
                ? labels.savingChart
                : saved
                  ? labels.chartSaved
                  : labels.saveChart}
            </button>
            {signInRequired ? (
              <p className="mt-3 text-small text-muted-foreground">
                {labels.signInToSave}{" "}
                <Link
                  href="/account"
                  locale={locale}
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {labels.accountLink}
                </Link>
              </p>
            ) : null}
            <ApiFeedback error={saveError} />
          </div>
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
