import { describe, expect, it } from "vitest";
import {
	isSearchShortcut,
	pageCount,
	parseQueryString,
	parseSearchParams,
	stringifyQueryString,
	suggestionView,
} from "./search";

describe("query strings", () => {
	it.each([
		"0101",
		"101",
		"010121000000",
		"1.5",
		"true",
		'"at"',
	])("keeps %s as the text that was typed", (q) => {
		const written = stringifyQueryString({ q });

		expect(parseQueryString(written)).toEqual({ q });
	});

	it("writes what a plain GET form sends", () => {
		expect(stringifyQueryString({ q: "canlı at", sayfa: 2 })).toBe(
			"?q=canl%C4%B1+at&sayfa=2",
		);
		expect(parseQueryString("?q=canl%C4%B1+at")).toEqual({ q: "canlı at" });
	});

	it("leaves out missing values", () => {
		expect(stringifyQueryString({ q: undefined })).toBe("");
	});
});

describe("parseSearchParams", () => {
	it("reads the query and the page", () => {
		expect(parseSearchParams({ q: "at", sayfa: "3" })).toEqual({
			q: "at",
			sayfa: 3,
		});
	});

	it.each([
		"1",
		"0",
		"-2",
		"1.5",
		"abc",
		"5001",
	])("treats page %s as the first", (sayfa) => {
		expect(parseSearchParams({ q: "at", sayfa }).sayfa).toBeUndefined();
	});

	it("drops an empty query", () => {
		expect(parseSearchParams({ q: "" }).q).toBeUndefined();
		expect(parseSearchParams({}).q).toBeUndefined();
	});

	it("cuts a query to the length the API takes", () => {
		expect(parseSearchParams({ q: "a".repeat(300) }).q).toHaveLength(200);
	});
});

describe("pageCount", () => {
	it.each([
		[0, 1],
		[20, 1],
		[21, 2],
		[41, 3],
		[500_000, 5000],
	])("has for %i results %i pages", (count, pages) => {
		expect(pageCount(count, 20)).toBe(pages);
	});
});

describe("suggestionView", () => {
	const answer = (count: number, similar = false) => ({
		count,
		similar,
		results: Array.from({ length: Math.min(count, 20) }, (_, i) => i),
	});
	const view = (
		text: string,
		data: ReturnType<typeof answer> | null | undefined,
		{ isError = false, stale = false } = {},
	) => suggestionView(text, { data, isError, stale });

	it.each(["", "a", "  a  "])("waits for two characters, not %j", (text) => {
		expect(view(text, answer(3))).toEqual({ kind: "before" });
	});

	it("shows the first eight", () => {
		expect(view("at", answer(50))).toEqual({
			kind: "results",
			results: [0, 1, 2, 3, 4, 5, 6, 7],
			similar: false,
		});
	});

	it("says which are similar", () => {
		expect(view("kahbe", answer(1, true))).toMatchObject({ similar: true });
	});

	it("takes a missing `similar` as false", () => {
		const data = { count: 1, results: [0] };

		expect(
			suggestionView("at", { data, isError: false, stale: false }),
		).toMatchObject({ similar: false });
	});

	it("tells nothing found from search being down", () => {
		expect(view("zzzz", answer(0))).toEqual({ kind: "none" });
		expect(view("at", null)).toEqual({ kind: "down" });
		expect(view("at", undefined, { isError: true })).toEqual({ kind: "down" });
	});

	it("keeps earlier results while the next ones come", () => {
		expect(view("atl", answer(2), { stale: true }).kind).toBe("results");
	});

	it.each([
		["nothing", answer(0)],
		["a failure", null],
		["no answer", undefined],
	])("says nothing yet after %s for an earlier text", (_, data) => {
		expect(view("atl", data, { stale: true })).toEqual({ kind: "waiting" });
	});
});

describe("isSearchShortcut", () => {
	const press = (key: string, held: Record<string, boolean>) =>
		isSearchShortcut({
			key,
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			shiftKey: false,
			...held,
		});

	it("is Ctrl+K or ⌘K", () => {
		expect(press("k", { ctrlKey: true })).toBe(true);
		expect(press("K", { metaKey: true })).toBe(true);
	});

	it("is nothing else", () => {
		expect(press("k", {})).toBe(false);
		expect(press("j", { ctrlKey: true })).toBe(false);
		expect(press("k", { ctrlKey: true, shiftKey: true })).toBe(false);
		expect(press("k", { ctrlKey: true, altKey: true })).toBe(false);
	});
});
