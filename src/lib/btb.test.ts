import { describe, expect, it, vi } from "vitest";
import {
	BTB_LIMIT,
	type BtbResult,
	btbTabLabel,
	formatBtbDate,
	formatSyncedAt,
	hasBtbTab,
	isTruncated,
	readBtb,
} from "./btb";
import { messages } from "./messages";

const entry = (no: string) => ({
	no,
	validity_start: "2026-12-09",
	description: "Eşya",
	rationale: "Genel Kural 1",
});

const ok = (count: number, listed = count): BtbResult => ({
	status: "ok",
	count,
	syncedAt: "2026-12-22T21:30:00Z",
	results: Array.from({ length: listed }, (_, i) => entry(`TR${i}`)),
});

const answer = (status: number, data?: object) =>
	Promise.resolve({
		data: data as never,
		response: new Response(null, { status }),
	});

describe("readBtb", () => {
	it("reads the count, the sync time and the entries", async () => {
		const result = await readBtb(
			answer(200, {
				count: 143,
				synced_at: "2026-12-22T21:30:00Z",
				results: [entry("TR1")],
			}),
			vi.fn(),
		);
		expect(result).toEqual({
			status: "ok",
			count: 143,
			syncedAt: "2026-12-22T21:30:00Z",
			results: [entry("TR1")],
		});
	});

	it("keeps a sync time that is null", async () => {
		const result = await readBtb(
			answer(200, { count: 0, synced_at: null, results: [] }),
			vi.fn(),
		);
		expect(result).toMatchObject({ status: "ok", syncedAt: null });
	});

	it.each([404, 500, 503])("a %s is unavailable and reported", async (code) => {
		const report = vi.fn();
		expect(await readBtb(answer(code), report)).toEqual({
			status: "unavailable",
		});
		expect(report).toHaveBeenCalledOnce();
	});

	it("a network failure or a timeout is unavailable, not thrown", async () => {
		const report = vi.fn();
		const timeout = new DOMException(
			"The operation timed out.",
			"TimeoutError",
		);
		expect(await readBtb(Promise.reject(timeout), report)).toEqual({
			status: "unavailable",
		});
		expect(report).toHaveBeenCalledWith(timeout);
	});

	it("a failing report does not fail the page", async () => {
		const report = vi.fn().mockRejectedValue(new Error("sentry down"));
		expect(await readBtb(answer(500), report)).toEqual({
			status: "unavailable",
		});
	});
});

describe("the tab", () => {
	it("is labelled with the real count", () => {
		expect(btbTabLabel(ok(143, 100), messages.btb.tab)).toBe("BTB (143)");
		expect(btbTabLabel(ok(1), messages.btb.tab)).toBe("BTB (1)");
	});

	it("is labelled BTB alone when the load failed", () => {
		expect(btbTabLabel({ status: "unavailable" }, messages.btb.tab)).toBe(
			"BTB",
		);
	});

	it("is absent for no BTB and while nothing was asked", () => {
		expect(hasBtbTab(ok(0))).toBe(false);
		expect(hasBtbTab(undefined)).toBe(false);
	});

	it("is there for entries and for a failed load", () => {
		expect(hasBtbTab(ok(1))).toBe(true);
		expect(hasBtbTab({ status: "unavailable" })).toBe(true);
	});
});

describe("the first-100 line", () => {
	it("shows when fewer entries came than the total", () => {
		expect(isTruncated(ok(143, BTB_LIMIT))).toBe(true);
	});

	it("does not show when all came", () => {
		expect(isTruncated(ok(100, 100))).toBe(false);
		expect(isTruncated(ok(3))).toBe(false);
		expect(isTruncated({ status: "unavailable" })).toBe(false);
	});

	it("says the limit that the API applies", () => {
		expect(messages.btb.firstHundred).toContain(`İlk ${BTB_LIMIT} kayıt`);
	});
});

describe("dates", () => {
	it("shows a validity start as DD/MM/YYYY without a time zone", () => {
		expect(formatBtbDate("2026-12-09")).toBe("09/12/2026");
	});

	it("shows the sync day by the clock in Türkiye", () => {
		// 21:30 UTC is already the next day there.
		expect(formatSyncedAt("2026-12-22T21:30:00Z")).toBe("23/12/2026");
	});
});
