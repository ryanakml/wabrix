import { jsonSchema, tool } from "ai";
import { DAY_MS, DEFINITIONS, PERIODS, type MetricKey, type Period, type Snapshot } from "./overviewContract.js";

const keys = Object.keys(DEFINITIONS) as MetricKey[];
const units: Partial<Record<MetricKey, "percent" | "ms" | "usd">> = {
  resolution: "percent", groundedness: "percent", gapRate: "percent", delivery: "percent",
  firstResponse: "ms", replyLatency: "ms", webhookLatency: "ms", cost: "usd",
};

const periods = PERIODS.map(String);
type Input = { keys?: MetricKey[]; days?: string; through?: string };
type Evidence = { tool: string; days: Period; from?: number; to?: number };
type Options = {
  defaultDays: Period;
  defaultKeys: string[];
  loadSnapshot: (days: Period, cutoff?: number) => Promise<Snapshot | null>;
  recordEvidence: (evidence: Evidence) => void;
};

const inputSchema = jsonSchema<Input>({
  type: "object", additionalProperties: false,
  properties: {
    keys: { type: "array", maxItems: 17, items: { type: "string", enum: keys }, description: "Omit to use the mentioned metrics, or all dashboard metrics if none were mentioned." },
    days: { type: "string", enum: periods, description: "Use the Dashboard selection unless the user explicitly asks for a different duration." },
    through: { type: "string", description: "Optional explicit last included UTC calendar date, YYYY-MM-DD. Demo and seeded data use their fixed snapshot dates." },
  },
}, {
  validate: (input) => {
    const value = input as Input | null;
    if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.keys(value).some((key) => !["keys", "days", "through"].includes(key)) ||
      (value.keys !== undefined && (!Array.isArray(value.keys) || value.keys.length > 17 || !value.keys.every((key) => keys.includes(key)))) ||
      (value.days !== undefined && !periods.includes(value.days)) ||
      (value.through !== undefined && (typeof value.through !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.through)))) {
      return { success: false, error: new Error("Use known metric keys, a 7/30/90 day period, and an optional YYYY-MM-DD cutoff.") };
    }
    return { success: true, value };
  },
});

type Operation = "get_dashboard_metrics" | "compare_periods" | "get_historical_trends" | "get_metric_breakdowns" | "get_supporting_records";

export function workspaceAssistantTools(options: Options) {
  const snapshots = new Map<string, Promise<Snapshot | null>>();
  function read(days: Period, cutoff?: number) {
    const key = `${days}:${cutoff ?? "default"}`;
    const existing = snapshots.get(key);
    if (existing) return existing;
    const snapshot = options.loadSnapshot(days, cutoff);
    snapshots.set(key, snapshot);
    return snapshot;
  }
  function make(operation: Operation, description: string) {
    return tool({
      description, inputSchema,
      execute: async (input) => {
        const days = PERIODS.find((period) => String(period) === input.days) ?? options.defaultDays;
        const through = input.through;
        const start = through ? Date.parse(through + "T00:00:00Z") : undefined;
        if (through && (start === undefined || !Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== through)) {
          return { status: "unavailable", reason: "Invalid UTC calendar date." };
        }
        const cutoff = start === undefined ? undefined : start + DAY_MS;
        const snapshot = await read(days, cutoff);
        options.recordEvidence({ tool: operation, days, from: snapshot?.from, to: snapshot?.to });
        if (!snapshot) return { status: "unavailable", reason: "Data is unavailable for the requested period and environment." };
        const selected = [...new Set(input.keys?.length ? input.keys : options.defaultKeys.length
          ? options.defaultKeys.filter((key): key is MetricKey => keys.includes(key as MetricKey)) : keys)];
        return {
          status: "available",
          window: { fromInclusive: snapshot.from, toExclusive: snapshot.to, timezone: "UTC" },
          ...(operation === "compare_periods" ? { previousWindow: { fromInclusive: snapshot.from - days * DAY_MS, toExclusive: snapshot.from } } : {}),
          metrics: selected.map((key) => {
            const [label, definition] = DEFINITIONS[key];
            const meta = { key, label, definition, unit: units[key] ?? "count" };
            const metric = snapshot.metrics[key];
            if (!metric) return { ...meta, status: "unavailable" };
            const cohort = { value: metric.value, numerator: metric.numerator ?? null, denominator: metric.denominator ?? null,
              secondary: metric.secondary ?? null, primaryLabel: metric.primaryLabel ?? null };
            switch (operation) {
              case "get_dashboard_metrics": return { ...meta, status: "available", ...cohort, rows: metric.rows ?? null };
              case "compare_periods": return { ...meta, status: metric.previous === undefined ? "unavailable" : "available",
                current: metric.value, previous: metric.previous ?? null };
              case "get_historical_trends": return { ...meta, status: metric.series?.length ? "available" : "unavailable", buckets: metric.series ?? null };
              case "get_metric_breakdowns": return { ...meta, status: metric.rows?.length ? "available" : "unavailable", rows: metric.rows ?? null };
              case "get_supporting_records": return { ...meta, status: "available", ...cohort,
                coverage: metric.records?.length ? "At most eight recent, de-identified evidence records. This sample is not the full cohort."
                  : "Aggregate buckets and breakdowns only. A source record sample is unavailable.",
                records: metric.records ?? null, breakdown: metric.rows ?? null, buckets: metric.series ?? null };
            }
          }),
        };
      },
    });
  }

  return {
    get_dashboard_metrics: make("get_dashboard_metrics", "Read the exact workspace Overview values and any recorded cohort sizes."),
    compare_periods: make("compare_periods", "Compare Overview values to the immediately preceding equally long period."),
    get_historical_trends: make("get_historical_trends", "Read dated chart buckets from the Overview. Null values signify missing observations."),
    get_metric_breakdowns: make("get_metric_breakdowns", "Inspect the recorded rows behind an Overview metric, such as phone numbering region, handoff reasons, or knowledge topics."),
    get_supporting_records: make("get_supporting_records", "Read the counts, cohorts, and time buckets that support workspace dashboard drill-downs."),
  };
}
