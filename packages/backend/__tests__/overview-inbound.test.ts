import { convexTest } from "convex-test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.{js,ts}");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("Overview inbound data", () => {
  it("seeds the same November numbers and bar heights without duplicating records", async () => {
    vi.stubEnv("CONVEX_CLOUD_URL", "http://127.0.0.1:3210");
    vi.stubEnv("OVERVIEW_LOCAL_PREVIEW", "true");
    const t = convexTest(schema, modules);

    await t.mutation(internal.dashboard.seedOverviewInboundPreview, {});
    await t.mutation(internal.dashboard.seedOverviewInboundPreview, {});
    const preview = await t.query(api.dashboard.getOverviewInboundPreview, {});

    expect(preview?.total).toBe(14_800);
    expect(preview?.changePercent).toBe(18.4);
    expect(preview?.countries).toEqual([
      { countryCode: "ID", count: 8_400 },
      { countryCode: "SG", count: 2_600 },
      { countryCode: "MY", count: 1_900 },
      { countryCode: "AU", count: 1_100 },
      { countryCode: "US", count: 800 },
    ]);
    const counts = preview?.series.map(({ count }) => count) ?? [];
    expect(counts.map((count) => Math.round(100 * count / Math.max(...counts)))).toEqual([
      54, 60, 65, 71, 80, 86, 92, 100, 83,
    ]);
    const workspaceCount = await t.run(async (ctx) => (await ctx.db.query("organizations").take(2)).length);
    expect(workspaceCount).toBe(1);

    const period = await t.query(api.overviewMetrics.getPreview, { days: 7 });
    expect(period?.metrics.inbound).toMatchObject({
      value: 14_800,
      rows: [
        { label: "ID", value: 8_400 },
        { label: "SG", value: 2_600 },
        { label: "MY", value: 1_900 },
        { label: "AU", value: 1_100 },
        { label: "US", value: 800 },
      ],
    });

    vi.stubEnv("CONVEX_CLOUD_URL", "https://test.convex.cloud");
    await expect(t.query(api.dashboard.getOverviewInboundPreview, {})).rejects.toThrow("only available");
    await expect(t.query(api.overviewMetrics.getPreview, { days: 7 })).rejects.toThrow("only available");
    await expect(t.mutation(internal.dashboard.seedOverviewInboundPreview, {})).rejects.toThrow("only available");
  });

  it("counts inbound by org and compares equal completed days only when history reconciles", async () => {
    vi.useFakeTimers();
    const now = Date.UTC(2026, 10, 23, 12);
    vi.setSystemTime(now);
    const t = convexTest(schema, modules);
    const [organizationId, otherOrgId] = await t.run(async (ctx) => {
      const one = await ctx.db.insert("organizations", {
        clerkOrgId: "org_overview",
        name: "Overview test",
        createdAt: now,
        updatedAt: now,
      });
      const two = await ctx.db.insert("organizations", {
        clerkOrgId: "org_other",
        name: "Other workspace",
        createdAt: now,
        updatedAt: now,
      });
      const userId = await ctx.db.insert("users", {
        clerkId: "user_overview",
        email: "overview-test@example.com",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("orgMembers", {
        userId,
        clerkUserId: "user_overview",
        orgId: one,
        clerkOrgId: "org_overview",
        role: "org:member",
        createdAt: now,
        updatedAt: now,
      });
      return [one, two];
    });
    const member = t.withIdentity({ subject: "user_overview", org_id: "org_overview" });
    const addInbound = (timestamp: number, count: number, inboundCountryCode?: string) =>
      t.mutation(internal.billing.incrementUsageCountersMutation, {
        organizationId,
        now: timestamp,
        inboundMessageCount: count,
        inboundCountryCode,
      });
    await addInbound(Date.UTC(2026, 9, 22), 10);
    await addInbound(Date.UTC(2026, 9, 27), 90);
    await addInbound(Date.UTC(2026, 10, 22), 8, "ID");
    await addInbound(Date.UTC(2026, 10, 22, 12), 4, "ID");
    const today = await addInbound(now, 500);
    await t.mutation(internal.billing.incrementUsageCountersMutation, {
      organizationId: otherOrgId,
      now,
      inboundMessageCount: 1000,
    });

    const result = await member.query(api.dashboard.getOverviewInboundState, {});
    expect(result).toMatchObject({ clerkOrgId: "org_overview", total: 512, changePercent: 20 });
    expect(result.countries).toEqual([
      { countryCode: "ZZ", count: 500 },
      { countryCode: "ID", count: 12 },
    ]);
    expect(result.series.slice(-2).map(({ count }) => count)).toEqual([100, 512]);
    await expect(t.query(api.dashboard.getOverviewInboundState, {})).rejects.toThrow("Unauthenticated");

    const [before, during] = [Date.UTC(2026, 10, 15), Date.UTC(2026, 10, 22)];
    await t.run(async (ctx) => {
      for (const [eventKey, org, receivedAt, normalizedAt] of [
        ["old-event", organizationId, before, before + 50],
        ["processed-event", organizationId, during, during + 40],
        ["pending-event", organizationId, during, undefined],
        ["other-workspace-event", otherOrgId, during, during + 100],
      ] as const) {
        await ctx.db.insert("whatsappWebhookEvents", {
          organizationId: org, eventKey, eventType: "messages", signatureValid: true,
          processingStatus: normalizedAt === undefined ? "received" : "normalized",
          attemptCount: 3, mediaDownloadStatus: "not_applicable", mediaDownloadPriority: "normal",
          rawPayload: "{}", receivedAt, lastReceivedAt: receivedAt, normalizedAt, createdAt: receivedAt, updatedAt: receivedAt,
        });
      }
    });
    const overview = await member.query(api.overviewMetrics.get, { days: 7 });
    expect(overview.to).toBe(Date.UTC(2026, 10, 23));
    expect(overview.from).toBe(Date.UTC(2026, 10, 16));
    expect(overview.metrics.inbound).toMatchObject({ value: 12, rows: [{ label: "ID", value: 12 }] });
    expect(overview.metrics.webhookEvents).toMatchObject({ value: 1, previous: 1, denominator: 2 });
    expect(overview.metrics.webhookLatency).toMatchObject({ value: 40, previous: 50 });
    expect(overview.metrics.resolution).toBeUndefined();
    await expect(t.query(api.overviewMetrics.get, { days: 7 })).rejects.toThrow("Unauthenticated");

    await t.run((ctx) => ctx.db.patch(today, { inboundMessageCount: 513 }));
    await expect(member.query(api.dashboard.getOverviewInboundState, {})).resolves.toMatchObject({
      total: 513,
      changePercent: null,
      countries: null,
    });
  });
});
